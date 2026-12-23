const express = require('express');
const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const calculateDays = (startDate, endDate) => {
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  return diff;
};

const BALANCE_KEY = {
  Annual: 'annual',
  Sick: 'sick',
  Casual: 'casual',
};

// GET /api/leaves
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { status = '', leaveType = '', employee = '' } = req.query;
    const isManager = ['admin', 'hr'].includes(req.user.role);
    const filter = {};

    if (!isManager) {
      const empId = req.user.employee?._id || req.user.employee;
      if (!empId) return res.json({ leaves: [] });
      filter.employee = empId;
    } else if (employee) {
      filter.employee = employee;
    }

    if (status) filter.status = status;
    if (leaveType) filter.leaveType = leaveType;

    const leaves = await Leave.find(filter)
      .sort({ createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department leaveBalance',
        populate: { path: 'department', select: 'name code' },
      })
      .populate('reviewedBy', 'name role');

    res.json({ leaves });
  })
);

// POST /api/leaves
router.post(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const isManager = ['admin', 'hr'].includes(req.user.role);
    const linkedEmpId = req.user.employee?._id || req.user.employee;
    const employeeId = isManager && req.body.employee ? req.body.employee : linkedEmpId;

    if (!employeeId) {
      return res.status(400).json({ message: 'Please select an employee or link your account to an employee profile.' });
    }

    const { leaveType, startDate, endDate, reason } = req.body;
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({ message: 'Leave type, start date, end date, and reason are required.' });
    }

    const days = calculateDays(startDate, endDate);
    if (!Number.isFinite(days) || days < 1) {
      return res.status(400).json({ message: 'End date must be on or after the start date.' });
    }

    const emp = await Employee.findById(employeeId);
    if (!emp) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const balanceKey = BALANCE_KEY[leaveType];
    if (balanceKey && (emp.leaveBalance?.[balanceKey] ?? 0) < days) {
      return res.status(400).json({
        message: `Insufficient ${leaveType} leave balance. Available: ${emp.leaveBalance?.[balanceKey] ?? 0} day(s).`,
      });
    }

    // Check overlapping pending/approved leaves
    const overlap = await Leave.findOne({
      employee: employeeId,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });
    if (overlap) {
      return res.status(409).json({
        message: `Overlaps with an existing ${overlap.status.toLowerCase()} leave (${overlap.startDate} to ${overlap.endDate}).`,
      });
    }

    const leave = await Leave.create({
      employee: employeeId,
      leaveType,
      startDate,
      endDate,
      days,
      reason: String(reason).trim(),
    });

    const populated = await Leave.findById(leave._id).populate({
      path: 'employee',
      select: 'firstName lastName employeeCode designation department leaveBalance',
      populate: { path: 'department', select: 'name code' },
    });

    res.status(201).json({ leave: populated });
  })
);

// PATCH /api/leaves/:id/status (Approve / Reject / Cancel)
router.patch(
  '/:id/status',
  protect,
  asyncHandler(async (req, res) => {
    const { status, adminComment = '' } = req.body;
    const isManager = ['admin', 'hr'].includes(req.user.role);
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    const empId = String(req.user.employee?._id || req.user.employee || '');
    if (!isManager) {
      if (status !== 'Cancelled' || String(leave.employee) !== empId) {
        return res.status(403).json({ message: 'You can only cancel your own leave requests.' });
      }
      if (leave.status !== 'Pending') {
        return res.status(400).json({ message: 'Only pending requests can be cancelled.' });
      }
    } else if (!['Approved', 'Rejected', 'Cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid leave status.' });
    }

    const prevStatus = leave.status;
    if (prevStatus === status) {
      return res.json({ leave });
    }

    const balanceKey = BALANCE_KEY[leave.leaveType];
    if (balanceKey) {
      const emp = await Employee.findById(leave.employee);
      if (emp) {
        if (status === 'Approved' && prevStatus !== 'Approved') {
          if ((emp.leaveBalance?.[balanceKey] ?? 0) < leave.days) {
            return res.status(400).json({
              message: `Employee has insufficient ${leave.leaveType} leave balance.`,
            });
          }
          emp.leaveBalance[balanceKey] -= leave.days;
          await emp.save();
        } else if (prevStatus === 'Approved' && status !== 'Approved') {
          emp.leaveBalance[balanceKey] += leave.days;
          await emp.save();
        }
      }
    }

    leave.status = status;
    leave.adminComment = String(adminComment).trim();
    if (isManager && status !== 'Cancelled') {
      leave.reviewedBy = req.user._id;
      leave.reviewedAt = new Date();
    }
    await leave.save();

    const populated = await Leave.findById(leave._id)
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation department leaveBalance',
        populate: { path: 'department', select: 'name code' },
      })
      .populate('reviewedBy', 'name role');

    res.json({ leave: populated, message: `Leave ${status.toLowerCase()}.` });
  })
);

// DELETE /api/leaves/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const leave = await Leave.findByIdAndDelete(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }
    res.json({ message: 'Leave record deleted.' });
  })
);

module.exports = router;
