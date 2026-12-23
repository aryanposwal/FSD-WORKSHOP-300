const express = require('express');
const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const computeNet = ({ basicSalary, allowances, bonus, deductions, tax, unpaidLeaveDays }) => {
  const unpaidDeduction = unpaidLeaveDays > 0 ? Math.round((basicSalary / 30) * unpaidLeaveDays) : 0;
  const gross = basicSalary + allowances + bonus;
  const totalDed = deductions + tax + unpaidDeduction;
  return Math.max(0, Math.round(gross - totalDed));
};

// GET /api/payroll
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { month = '', year = '', status = '', employee = '' } = req.query;
    const isManager = ['admin', 'hr'].includes(req.user.role);
    const filter = {};

    if (!isManager) {
      const empId = req.user.employee?._id || req.user.employee;
      if (!empId) return res.json({ payrolls: [], summary: { totalNet: 0, totalGross: 0, paidCount: 0, pendingCount: 0 } });
      filter.employee = empId;
    } else if (employee) {
      filter.employee = employee;
    }

    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    if (status) filter.status = status;

    const payrolls = await Payroll.find(filter)
      .sort({ year: -1, month: -1, createdAt: -1 })
      .populate({
        path: 'employee',
        select: 'firstName lastName employeeCode designation email department',
        populate: { path: 'department', select: 'name code' },
      });

    const summary = payrolls.reduce(
      (acc, p) => {
        acc.totalNet += p.netSalary || 0;
        acc.totalGross += (p.basicSalary || 0) + (p.allowances || 0) + (p.bonus || 0);
        if (p.status === 'Paid') acc.paidCount += 1;
        else acc.pendingCount += 1;
        return acc;
      },
      { totalNet: 0, totalGross: 0, paidCount: 0, pendingCount: 0 }
    );

    res.json({ payrolls, summary });
  })
);

// POST /api/payroll/generate (Admin/HR generate for one or all active employees for a month/year)
router.post(
  '/generate',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const month = Number(req.body.month);
    const year = Number(req.body.year);
    const employeeId = req.body.employee || null;

    if (!month || month < 1 || month > 12 || !year || year < 2020) {
      return res.status(400).json({ message: 'Valid month (1-12) and year are required.' });
    }

    const empFilter = employeeId ? { _id: employeeId } : { status: { $in: ['Active', 'On Leave'] } };
    const employees = await Employee.find(empFilter);
    if (employees.length === 0) {
      return res.status(400).json({ message: 'No eligible employees found.' });
    }

    const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
    const created = [];
    const skipped = [];

    for (const emp of employees) {
      const exists = await Payroll.findOne({ employee: emp._id, month, year });
      if (exists) {
        skipped.push(emp.employeeCode);
        continue;
      }

      const unpaidLeaves = await Leave.find({
        employee: emp._id,
        leaveType: 'Unpaid',
        status: 'Approved',
        startDate: { $regex: `^${monthPrefix}` },
      });
      const unpaidLeaveDays = unpaidLeaves.reduce((sum, l) => sum + (l.days || 0), 0);

      const basicSalary = Math.round(emp.salary || 0);
      const allowances = req.body.allowances !== undefined
        ? Number(req.body.allowances)
        : Math.round(basicSalary * 0.15);
      const bonus = Number(req.body.bonus) || 0;
      const deductions = req.body.deductions !== undefined
        ? Number(req.body.deductions)
        : Math.round(basicSalary * 0.05);
      const tax = req.body.tax !== undefined
        ? Number(req.body.tax)
        : Math.round(basicSalary * 0.08);
      const netSalary = computeNet({
        basicSalary,
        allowances,
        bonus,
        deductions,
        tax,
        unpaidLeaveDays,
      });

      const doc = await Payroll.create({
        employee: emp._id,
        month,
        year,
        basicSalary,
        allowances,
        bonus,
        deductions,
        tax,
        unpaidLeaveDays,
        netSalary,
        status: 'Pending',
        notes: req.body.notes ? String(req.body.notes).trim() : '',
      });
      created.push(doc);
    }

    res.status(201).json({
      message: `Generated ${created.length} payroll record(s)${skipped.length ? `, skipped ${skipped.length} existing` : ''}.`,
      createdCount: created.length,
      skippedCount: skipped.length,
    });
  })
);

// PUT /api/payroll/:id
router.put(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      return res.status(404).json({ message: 'Payroll record not found.' });
    }

    const numericFields = ['basicSalary', 'allowances', 'bonus', 'deductions', 'tax', 'unpaidLeaveDays'];
    for (const field of numericFields) {
      if (req.body[field] !== undefined) {
        payroll[field] = Math.max(0, Number(req.body[field]) || 0);
      }
    }
    if (req.body.notes !== undefined) payroll.notes = String(req.body.notes).trim();
    if (req.body.status && ['Pending', 'Processed', 'Paid'].includes(req.body.status)) {
      payroll.status = req.body.status;
      payroll.paidAt = req.body.status === 'Paid' ? payroll.paidAt || new Date() : null;
    }

    payroll.netSalary = computeNet(payroll);
    await payroll.save();

    const populated = await Payroll.findById(payroll._id).populate({
      path: 'employee',
      select: 'firstName lastName employeeCode designation email department',
      populate: { path: 'department', select: 'name code' },
    });

    res.json({ payroll: populated });
  })
);

// DELETE /api/payroll/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const deleted = await Payroll.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Payroll record not found.' });
    }
    res.json({ message: 'Payroll record deleted.' });
  })
);

module.exports = router;
