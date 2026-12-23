const express = require('express');
const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const todayString = () => new Date().toISOString().slice(0, 10);

const calcWorkHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (diffMs <= 0) return 0;
  return Math.round((diffMs / 3600000) * 100) / 100;
};

// GET /api/attendance
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { employee = '', date = '', month = '', status = '' } = req.query;
    const isManager = ['admin', 'hr'].includes(req.user.role);
    const filter = {};

    if (!isManager) {
      const empId = req.user.employee?._id || req.user.employee;
      if (!empId) return res.json({ records: [], summary: { total: 0, present: 0, late: 0, absent: 0, onLeave: 0 } });
      filter.employee = empId;
    } else if (employee) {
      filter.employee = employee;
    }

    if (date) {
      filter.date = date;
    } else if (month && /^\d{4}-\d{2}$/.test(month)) {
      filter.date = { $regex: `^${month}` };
    }

    if (status) filter.status = status;

    const records = await Attendance.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(300)
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department',
        populate: { path: 'department', select: 'name code' },
      });

    const summary = {
      total: records.length,
      present: records.filter((r) => r.status === 'Present').length,
      late: records.filter((r) => r.status === 'Late').length,
      halfDay: records.filter((r) => r.status === 'Half Day').length,
      absent: records.filter((r) => r.status === 'Absent').length,
      onLeave: records.filter((r) => r.status === 'On Leave').length,
    };

    res.json({ records, summary });
  })
);

// GET /api/attendance/today-status
router.get(
  '/today-status',
  protect,
  asyncHandler(async (req, res) => {
    const empId = req.user.employee?._id || req.user.employee;
    if (!empId) {
      return res.json({ linked: false, record: null, date: todayString() });
    }
    const record = await Attendance.findOne({ employee: empId, date: todayString() });
    res.json({ linked: true, record, date: todayString() });
  })
);

// POST /api/attendance/check-in
router.post(
  '/check-in',
  protect,
  asyncHandler(async (req, res) => {
    const empId = req.user.employee?._id || req.user.employee;
    if (!empId) {
      return res.status(400).json({ message: 'Your user account is not linked to an employee profile.' });
    }

    const today = todayString();
    const existing = await Attendance.findOne({ employee: empId, date: today });
    if (existing && existing.checkIn) {
      return res.status(409).json({ message: 'You have already checked in today.' });
    }

    const now = new Date();
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 30);

    const record = existing
      ? await Attendance.findByIdAndUpdate(
          existing._id,
          { checkIn: now, status: isLate ? 'Late' : 'Present', notes: req.body.notes || existing.notes },
          { new: true }
        )
      : await Attendance.create({
          employee: empId,
          date: today,
          checkIn: now,
          status: isLate ? 'Late' : 'Present',
          notes: req.body.notes || '',
        });

    res.status(201).json({ record, message: `Checked in at ${now.toLocaleTimeString()}.` });
  })
);

// POST /api/attendance/check-out
router.post(
  '/check-out',
  protect,
  asyncHandler(async (req, res) => {
    const empId = req.user.employee?._id || req.user.employee;
    if (!empId) {
      return res.status(400).json({ message: 'Your user account is not linked to an employee profile.' });
    }

    const today = todayString();
    const record = await Attendance.findOne({ employee: empId, date: today });
    if (!record || !record.checkIn) {
      return res.status(400).json({ message: 'Please check in first before checking out.' });
    }
    if (record.checkOut) {
      return res.status(409).json({ message: 'You have already checked out today.' });
    }

    const now = new Date();
    record.checkOut = now;
    record.workHours = calcWorkHours(record.checkIn, now);
    if (record.workHours > 0 && record.workHours < 4) {
      record.status = 'Half Day';
    }
    await record.save();

    res.json({ record, message: `Checked out at ${now.toLocaleTimeString()}.` });
  })
);

// POST /api/attendance (Admin/HR manual mark or upsert)
router.post(
  '/',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const { employee, date, status, checkInTime, checkOutTime, notes } = req.body;
    if (!employee || !date || !status) {
      return res.status(400).json({ message: 'Employee, date, and status are required.' });
    }

    const empExists = await Employee.findById(employee);
    if (!empExists) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const checkIn = checkInTime ? new Date(`${date}T${checkInTime}:00`) : null;
    const checkOut = checkOutTime ? new Date(`${date}T${checkOutTime}:00`) : null;
    const workHours = calcWorkHours(checkIn, checkOut);

    const record = await Attendance.findOneAndUpdate(
      { employee, date },
      {
        employee,
        date,
        status,
        checkIn,
        checkOut,
        workHours,
        notes: notes ? String(notes).trim() : '',
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate({
      path: 'employee',
      select: 'firstName lastName employeeCode designation department',
      populate: { path: 'department', select: 'name code' },
    });

    res.status(201).json({ record });
  })
);

// DELETE /api/attendance/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const deleted = await Attendance.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Attendance record not found.' });
    }
    res.json({ message: 'Attendance record deleted.' });
  })
);

module.exports = router;
