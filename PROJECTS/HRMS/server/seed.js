const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const connectDB = require('./config/db');
const User = require('./models/User');
const Department = require('./models/Department');
const Employee = require('./models/Employee');
const Attendance = require('./models/Attendance');
const Leave = require('./models/Leave');
const Payroll = require('./models/Payroll');
const Announcement = require('./models/Announcement');

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const seed = async () => {
  await connectDB();

  console.log('[Seed] Ensuring departments...');
  const deptDefs = [
    { name: 'Engineering', code: 'ENG', description: 'Product engineering, cloud infrastructure, and QA.', managerName: 'Aarav Sharma', budget: 4800000 },
    { name: 'Human Resources', code: 'HR', description: 'Talent acquisition, employee relations, and compliance.', managerName: 'Priya Verma', budget: 1400000 },
    { name: 'Product & Design', code: 'PRD', description: 'Product strategy, UX research, and interface design.', managerName: 'Neha Kulkarni', budget: 2100000 },
    { name: 'Finance', code: 'FIN', description: 'Accounting, payroll operations, and financial planning.', managerName: 'Rohan Mehta', budget: 1800000 },
    { name: 'Sales & Marketing', code: 'SLS', description: 'Enterprise sales, partnerships, and growth marketing.', managerName: 'Ananya Gupta', budget: 2600000 },
  ];

  const depts = {};
  for (const def of deptDefs) {
    let dept = await Department.findOne({ code: def.code });
    if (!dept) {
      dept = await Department.create(def);
    }
    depts[def.code] = dept;
  }

  console.log('[Seed] Ensuring employees...');
  const empDefs = [
    { code: 'EMP-1001', firstName: 'Aarav', lastName: 'Sharma', email: 'admin@hrms.local', phone: '+91 98100 10001', dept: 'ENG', designation: 'VP of Engineering', salary: 165000, location: 'Noida HQ', joining: '2022-03-14' },
    { code: 'EMP-1002', firstName: 'Priya', lastName: 'Verma', email: 'hr@hrms.local', phone: '+91 98100 10002', dept: 'HR', designation: 'HR Manager', salary: 98000, location: 'Noida HQ', joining: '2022-07-01' },
    { code: 'EMP-1003', firstName: 'Kabir', lastName: 'Nair', email: 'employee@hrms.local', phone: '+91 98100 10003', dept: 'ENG', designation: 'Full-Stack Developer', salary: 85000, location: 'Noida HQ', joining: '2023-01-16' },
    { code: 'EMP-1004', firstName: 'Neha', lastName: 'Kulkarni', email: 'neha.k@hrms.local', phone: '+91 98100 10004', dept: 'PRD', designation: 'Lead Product Designer', salary: 112000, location: 'Bengaluru', joining: '2022-10-10' },
    { code: 'EMP-1005', firstName: 'Rohan', lastName: 'Mehta', email: 'rohan.m@hrms.local', phone: '+91 98100 10005', dept: 'FIN', designation: 'Finance Lead', salary: 108000, location: 'Mumbai', joining: '2023-02-06' },
    { code: 'EMP-1006', firstName: 'Ananya', lastName: 'Gupta', email: 'ananya.g@hrms.local', phone: '+91 98100 10006', dept: 'SLS', designation: 'Growth Manager', salary: 92000, location: 'Gurugram', joining: '2023-05-22' },
    { code: 'EMP-1007', firstName: 'Vikram', lastName: 'Joshi', email: 'vikram.j@hrms.local', phone: '+91 98100 10007', dept: 'ENG', designation: 'Backend Engineer', salary: 78000, location: 'Remote', joining: '2023-08-14' },
    { code: 'EMP-1008', firstName: 'Ishita', lastName: 'Roy', email: 'ishita.r@hrms.local', phone: '+91 98100 10008', dept: 'PRD', designation: 'Product Analyst', salary: 72000, location: 'Bengaluru', joining: '2024-01-08' },
    { code: 'EMP-1009', firstName: 'Siddharth', lastName: 'Patel', email: 'siddharth.p@hrms.local', phone: '+91 98100 10009', dept: 'SLS', designation: 'Account Executive', salary: 68000, location: 'Pune', joining: '2024-03-04' },
    { code: 'EMP-1010', firstName: 'Meera', lastName: 'Iyer', email: 'meera.i@hrms.local', phone: '+91 98100 10010', dept: 'FIN', designation: 'Payroll Specialist', salary: 64000, location: 'Noida HQ', joining: '2024-06-17' },
  ];

  const emps = {};
  for (const def of empDefs) {
    let emp = await Employee.findOne({ employeeCode: def.code });
    if (!emp) {
      emp = await Employee.create({
        employeeCode: def.code,
        firstName: def.firstName,
        lastName: def.lastName,
        email: def.email,
        phone: def.phone,
        department: depts[def.dept]._id,
        designation: def.designation,
        employmentType: def.code === 'EMP-1009' ? 'Contract' : 'Full-Time',
        dateOfJoining: def.joining,
        salary: def.salary,
        status: 'Active',
        location: def.location,
        emergencyContact: 'Family Contact',
      });
    }
    emps[def.code] = emp;
  }

  console.log('[Seed] Ensuring demo users...');
  const userDefs = [
    { name: 'Aarav Sharma', email: 'admin@hrms.local', password: 'Admin@123', role: 'admin', employee: emps['EMP-1001']._id },
    { name: 'Priya Verma', email: 'hr@hrms.local', password: 'Hr@12345', role: 'hr', employee: emps['EMP-1002']._id },
    { name: 'Kabir Nair', email: 'employee@hrms.local', password: 'Emp@1234', role: 'employee', employee: emps['EMP-1003']._id },
  ];

  let adminUser = null;
  for (const def of userDefs) {
    let user = await User.findOne({ email: def.email });
    if (!user) {
      user = await User.create(def);
    }
    if (def.role === 'admin') adminUser = user;
  }

  console.log('[Seed] Ensuring attendance records (last 7 days)...');
  const empList = Object.values(emps);
  for (let d = 6; d >= 0; d -= 1) {
    const dateStr = dateOffset(-d);
    for (let i = 0; i < empList.length; i += 1) {
      const emp = empList[i];
      // Leave Kabir (employee@hrms.local) unchecked-in for today so check-in button can be tested live!
      if (d === 0 && emp.employeeCode === 'EMP-1003') continue;
      const exists = await Attendance.findOne({ employee: emp._id, date: dateStr });
      if (exists) continue;

      let status = 'Present';
      if ((i + d) % 9 === 0) status = 'Late';
      else if ((i + d) % 13 === 0) status = 'On Leave';
      else if (d > 0 && (i + d) % 11 === 0) status = 'Absent';

      const checkIn =
        status === 'Absent' || status === 'On Leave'
          ? null
          : new Date(`${dateStr}T${status === 'Late' ? '09:48:00' : '09:05:00'}`);
      const checkOut =
        d === 0 || status === 'Absent' || status === 'On Leave'
          ? null
          : new Date(`${dateStr}T18:10:00`);
      const workHours =
        checkIn && checkOut
          ? Math.round(((checkOut - checkIn) / 3600000) * 100) / 100
          : 0;

      await Attendance.create({
        employee: emp._id,
        date: dateStr,
        checkIn,
        checkOut,
        workHours,
        status,
      });
    }
  }

  console.log('[Seed] Ensuring leave requests...');
  const leaveCount = await Leave.countDocuments();
  if (leaveCount === 0) {
    await Leave.insertMany([
      {
        employee: emps['EMP-1003']._id,
        leaveType: 'Annual',
        startDate: dateOffset(4),
        endDate: dateOffset(6),
        days: 3,
        reason: 'Family vacation planned out of town.',
        status: 'Pending',
      },
      {
        employee: emps['EMP-1007']._id,
        leaveType: 'Sick',
        startDate: dateOffset(-2),
        endDate: dateOffset(-1),
        days: 2,
        reason: 'Seasonal fever and recovery.',
        status: 'Approved',
        reviewedBy: adminUser._id,
        reviewedAt: new Date(),
        adminComment: 'Get well soon.',
      },
      {
        employee: emps['EMP-1008']._id,
        leaveType: 'Casual',
        startDate: dateOffset(7),
        endDate: dateOffset(7),
        days: 1,
        reason: 'Personal administrative errand.',
        status: 'Pending',
      },
      {
        employee: emps['EMP-1009']._id,
        leaveType: 'Unpaid',
        startDate: dateOffset(-10),
        endDate: dateOffset(-9),
        days: 2,
        reason: 'Extended travel.',
        status: 'Rejected',
        reviewedBy: adminUser._id,
        reviewedAt: new Date(),
        adminComment: 'Overlaps with quarterly client review.',
      },
    ]);
  }

  console.log('[Seed] Ensuring payroll records...');
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const prevDate = new Date(currentYear, currentMonth - 2, 1);
  const prevMonth = prevDate.getMonth() + 1;
  const prevYear = prevDate.getFullYear();

  for (const period of [
    { month: prevMonth, year: prevYear, status: 'Paid' },
    { month: currentMonth, year: currentYear, status: 'Pending' },
  ]) {
    for (const emp of empList) {
      const exists = await Payroll.findOne({
        employee: emp._id,
        month: period.month,
        year: period.year,
      });
      if (exists) continue;
      const basicSalary = Math.round(emp.salary);
      const allowances = Math.round(basicSalary * 0.15);
      const bonus = emp.employeeCode === 'EMP-1001' ? 10000 : 0;
      const deductions = Math.round(basicSalary * 0.05);
      const tax = Math.round(basicSalary * 0.08);
      const netSalary = Math.max(0, basicSalary + allowances + bonus - deductions - tax);
      await Payroll.create({
        employee: emp._id,
        month: period.month,
        year: period.year,
        basicSalary,
        allowances,
        bonus,
        deductions,
        tax,
        unpaidLeaveDays: 0,
        netSalary,
        status: period.status,
        paidAt: period.status === 'Paid' ? new Date() : null,
      });
    }
  }

  console.log('[Seed] Ensuring announcements...');
  const annCount = await Announcement.countDocuments();
  if (annCount === 0) {
    await Announcement.insertMany([
      {
        title: 'Q4 Town Hall & Roadmap Briefing',
        content: 'Join us this Friday at 4:00 PM in the main conference room (or via video link) for the quarterly engineering and business update.',
        category: 'Event',
        pinned: true,
        author: adminUser._id,
      },
      {
        title: 'Updated Hybrid Work Policy',
        content: 'Employees may work remotely up to 2 days per week with prior team alignment. Please keep daily check-ins updated in the Attendance module.',
        category: 'Policy',
        pinned: false,
        author: adminUser._id,
      },
      {
        title: 'Year-End Payroll Cutoff Notice',
        content: 'Please submit all pending leave requests and reimbursement notes by the 25th of the month so payroll processing stays on schedule.',
        category: 'Urgent',
        pinned: false,
        author: adminUser._id,
      },
    ]);
  }

  console.log('[Seed] Completed successfully!');
  console.log('  Admin   : admin@hrms.local / Admin@123');
  console.log('  HR      : hr@hrms.local / Hr@12345');
  console.log('  Employee: employee@hrms.local / Emp@1234');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
