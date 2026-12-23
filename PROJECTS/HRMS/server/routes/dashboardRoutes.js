const express = require('express');
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const Announcement = require('../models/Announcement');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const todayString = () => new Date().toISOString().slice(0, 10);

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const today = todayString();
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [
      totalEmployees,
      activeEmployees,
      totalDepartments,
      todayAttendance,
      pendingLeaves,
      departmentStats,
      monthlyPayrollAgg,
      recentLeaves,
      announcements,
      attendanceTrendAgg,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'Active' }),
      Department.countDocuments({ isActive: true }),
      Attendance.aggregate([
        { $match: { date: today } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Leave.countDocuments({ status: 'Pending' }),
      Employee.aggregate([
        {
          $group: {
            _id: '$department',
            count: { $sum: 1 },
            avgSalary: { $avg: '$salary' },
          },
        },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: '$dept' },
        {
          $project: {
            _id: 0,
            departmentId: '$dept._id',
            name: '$dept.name',
            code: '$dept.code',
            count: 1,
            avgSalary: { $round: ['$avgSalary', 0] },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Payroll.aggregate([
        { $match: { month: currentMonth, year: currentYear } },
        {
          $group: {
            _id: null,
            totalNet: { $sum: '$netSalary' },
            paidCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] },
            },
            recordCount: { $sum: 1 },
          },
        },
      ]),
      Leave.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate({
          path: 'employee',
          select: 'firstName lastName employeeCode designation department',
          populate: { path: 'department', select: 'name code' },
        }),
      Announcement.find()
        .sort({ pinned: -1, createdAt: -1 })
        .limit(4)
        .populate('author', 'name role'),
      Attendance.aggregate([
        {
          $group: {
            _id: { date: '$date', status: '$status' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': -1 } },
        { $limit: 50 },
      ]),
    ]);

    const todaySummary = {
      Present: 0,
      Late: 0,
      'Half Day': 0,
      Absent: 0,
      'On Leave': 0,
    };
    for (const row of todayAttendance) {
      todaySummary[row._id] = row.count;
    }

    const presentToday =
      todaySummary.Present + todaySummary.Late + todaySummary['Half Day'];

    // Build last 7 days attendance trend
    const trendMap = {};
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      trendMap[key] = { date: key.slice(5), present: 0, absent: 0, leave: 0 };
    }
    for (const row of attendanceTrendAgg) {
      const dKey = row._id.date;
      if (!trendMap[dKey]) continue;
      if (['Present', 'Late', 'Half Day'].includes(row._id.status)) {
        trendMap[dKey].present += row.count;
      } else if (row._id.status === 'Absent') {
        trendMap[dKey].absent += row.count;
      } else if (row._id.status === 'On Leave') {
        trendMap[dKey].leave += row.count;
      }
    }

    const payrollSummary = monthlyPayrollAgg[0] || {
      totalNet: 0,
      paidCount: 0,
      recordCount: 0,
    };

    // Employee self-service summary
    let mySummary = null;
    const empId = req.user.employee?._id || req.user.employee;
    if (empId) {
      const [empDoc, myTodayAtt, myPendingLeaves] = await Promise.all([
        Employee.findById(empId).select('firstName lastName employeeCode leaveBalance designation'),
        Attendance.findOne({ employee: empId, date: today }),
        Leave.countDocuments({ employee: empId, status: 'Pending' }),
      ]);
      mySummary = {
        employee: empDoc,
        todayAttendance: myTodayAtt,
        pendingLeaves: myPendingLeaves,
      };
    }

    res.json({
      today,
      stats: {
        totalEmployees,
        activeEmployees,
        totalDepartments,
        presentToday,
        onLeaveToday: todaySummary['On Leave'],
        pendingLeaves,
        payrollMonth: currentMonth,
        payrollYear: currentYear,
        payrollTotal: payrollSummary.totalNet,
        payrollPaidCount: payrollSummary.paidCount,
        payrollRecordCount: payrollSummary.recordCount,
      },
      todaySummary,
      departmentStats,
      attendanceTrend: Object.values(trendMap),
      recentLeaves,
      announcements,
      mySummary,
    });
  })
);

module.exports = router;
