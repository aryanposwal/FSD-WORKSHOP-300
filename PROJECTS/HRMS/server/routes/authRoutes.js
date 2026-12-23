const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  employee: user.employee || null,
  isActive: user.isActive,
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
});

// POST /api/auth/register (creates employee-level account; links existing employee if email matches)
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const matchedEmployee = await Employee.findOne({ email: normalizedEmail }).select('_id');
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'employee',
      employee: matchedEmployee ? matchedEmployee._id : null,
    });

    const populated = await User.findById(user._id)
      .select('-password')
      .populate({
        path: 'employee',
        populate: { path: 'department', select: 'name code' },
      });

    const token = signToken(user._id);
    res.status(201).json({ token, user: sanitizeUser(populated) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() })
      .select('+password')
      .populate({
        path: 'employee',
        populate: { path: 'department', select: 'name code' },
      });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated.' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id);
    res.json({ token, user: sanitizeUser(user) });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
  })
);

// PUT /api/auth/profile
router.put(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    const { name, phone, address, emergencyContact } = req.body;
    if (name && String(name).trim()) {
      req.user.name = String(name).trim();
      await req.user.save({ validateBeforeSave: false });
    }

    if (req.user.employee) {
      const empUpdates = {};
      if (phone !== undefined) empUpdates.phone = String(phone).trim();
      if (address !== undefined) empUpdates.address = String(address).trim();
      if (emergencyContact !== undefined) {
        empUpdates.emergencyContact = String(emergencyContact).trim();
      }
      if (Object.keys(empUpdates).length > 0) {
        await Employee.findByIdAndUpdate(req.user.employee._id || req.user.employee, empUpdates);
      }
    }

    const refreshed = await User.findById(req.user._id)
      .select('-password')
      .populate({
        path: 'employee',
        populate: { path: 'department', select: 'name code' },
      });

    res.json({ message: 'Profile updated successfully.', user: sanitizeUser(refreshed) });
  })
);

// PUT /api/auth/password
router.put(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  })
);

module.exports = router;
