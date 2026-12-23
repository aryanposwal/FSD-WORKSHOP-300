const express = require('express');
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// GET /api/departments
router.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const [departments, counts] = await Promise.all([
      Department.find().sort({ name: 1 }),
      Employee.aggregate([
        {
          $group: {
            _id: '$department',
            employeeCount: { $sum: 1 },
            activeCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
            },
            monthlyPayroll: { $sum: '$salary' },
          },
        },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c]));
    const result = departments.map((dept) => {
      const stats = countMap.get(String(dept._id)) || {
        employeeCount: 0,
        activeCount: 0,
        monthlyPayroll: 0,
      };
      return {
        ...dept.toObject(),
        employeeCount: stats.employeeCount,
        activeCount: stats.activeCount,
        monthlyPayroll: stats.monthlyPayroll,
      };
    });

    res.json({ departments: result });
  })
);

// POST /api/departments
router.post(
  '/',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const { name, code, description, managerName, budget, isActive } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Department name and code are required.' });
    }

    const department = await Department.create({
      name: String(name).trim(),
      code: String(code).trim().toUpperCase(),
      description: description ? String(description).trim() : '',
      managerName: managerName ? String(managerName).trim() : '',
      budget: Number(budget) || 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({ department });
  })
);

// PUT /api/departments/:id
router.put(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const { name, code, description, managerName, budget, isActive } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (code !== undefined) updates.code = String(code).trim().toUpperCase();
    if (description !== undefined) updates.description = String(description).trim();
    if (managerName !== undefined) updates.managerName = String(managerName).trim();
    if (budget !== undefined) updates.budget = Number(budget) || 0;
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const department = await Department.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }
    res.json({ department });
  })
);

// DELETE /api/departments/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const empCount = await Employee.countDocuments({ department: req.params.id });
    if (empCount > 0) {
      return res.status(409).json({
        message: `Cannot delete department with ${empCount} assigned employee(s). Reassign them first.`,
      });
    }

    const deleted = await Department.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Department not found.' });
    }
    res.json({ message: 'Department deleted successfully.' });
  })
);

module.exports = router;
