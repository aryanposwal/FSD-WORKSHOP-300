const express = require('express');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const generateEmployeeCode = async () => {
  const employees = await Employee.find().select('employeeCode').lean();
  let maxNum = 1000;
  for (const e of employees) {
    const m = /^EMP-(\d+)$/.exec(e.employeeCode || '');
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `EMP-${maxNum + 1}`;
};

// GET /api/employees
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const {
      search = '',
      department = '',
      status = '',
      employmentType = '',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (employmentType) filter.employmentType = employmentType;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { firstName: regex },
        { lastName: regex },
        { email: regex },
        { employeeCode: regex },
        { designation: regex },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .populate('department', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Employee.countDocuments(filter),
    ]);

    res.json({
      employees,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  })
);

// GET /api/employees/:id
router.get(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.params.id).populate(
      'department',
      'name code'
    );
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }
    res.json({ employee });
  })
);

// POST /api/employees
router.post(
  '/',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const {
      employeeCode,
      firstName,
      lastName,
      email,
      phone,
      department,
      designation,
      employmentType,
      dateOfJoining,
      salary,
      status,
      location,
      address,
      emergencyContact,
      leaveBalance,
    } = req.body;

    if (!firstName || !lastName || !email || !department || !designation) {
      return res.status(400).json({
        message: 'First name, last name, email, department, and designation are required.',
      });
    }

    const deptExists = await Department.findById(department);
    if (!deptExists) {
      return res.status(400).json({ message: 'Selected department does not exist.' });
    }

    const code = employeeCode?.trim()
      ? employeeCode.trim().toUpperCase()
      : await generateEmployeeCode();

    const employee = await Employee.create({
      employeeCode: code,
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: String(email).toLowerCase().trim(),
      phone: phone ? String(phone).trim() : '',
      department,
      designation: String(designation).trim(),
      employmentType: employmentType || 'Full-Time',
      dateOfJoining: dateOfJoining || new Date(),
      salary: Number(salary) || 0,
      status: status || 'Active',
      location: location ? String(location).trim() : 'HQ',
      address: address ? String(address).trim() : '',
      emergencyContact: emergencyContact ? String(emergencyContact).trim() : '',
      ...(leaveBalance ? { leaveBalance } : {}),
    });

    const populated = await Employee.findById(employee._id).populate(
      'department',
      'name code'
    );
    res.status(201).json({ employee: populated });
  })
);

// PUT /api/employees/:id
router.put(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const allowedFields = [
      'employeeCode',
      'firstName',
      'lastName',
      'email',
      'phone',
      'department',
      'designation',
      'employmentType',
      'dateOfJoining',
      'salary',
      'status',
      'location',
      'address',
      'emergencyContact',
      'leaveBalance',
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (updates.department) {
      const deptExists = await Department.findById(updates.department);
      if (!deptExists) {
        return res.status(400).json({ message: 'Selected department does not exist.' });
      }
    }
    if (updates.salary !== undefined) {
      updates.salary = Number(updates.salary);
    }

    const employee = await Employee.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('department', 'name code');

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }
    res.json({ employee });
  })
);

// DELETE /api/employees/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    await Promise.all([
      Attendance.deleteMany({ employee: employee._id }),
      Leave.deleteMany({ employee: employee._id }),
      Payroll.deleteMany({ employee: employee._id }),
      User.updateMany({ employee: employee._id }, { $set: { employee: null } }),
    ]);

    res.json({ message: 'Employee and related records deleted successfully.' });
  })
);

module.exports = router;
