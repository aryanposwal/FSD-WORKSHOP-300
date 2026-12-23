const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      required: [true, 'Employee code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required.'],
      trim: true,
      maxlength: 60,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required.'],
      trim: true,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, 'Work email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address.'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 25,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required.'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required.'],
      trim: true,
      maxlength: 100,
    },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
      default: 'Full-Time',
    },
    dateOfJoining: {
      type: Date,
      required: [true, 'Date of joining is required.'],
      default: Date.now,
    },
    salary: {
      type: Number,
      required: [true, 'Monthly base salary is required.'],
      min: [0, 'Salary cannot be negative.'],
    },
    status: {
      type: String,
      enum: ['Active', 'On Leave', 'Resigned', 'Terminated'],
      default: 'Active',
    },
    location: {
      type: String,
      trim: true,
      default: 'HQ',
      maxlength: 100,
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 250,
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    leaveBalance: {
      annual: { type: Number, default: 18, min: 0 },
      sick: { type: Number, default: 10, min: 0 },
      casual: { type: Number, default: 8, min: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

employeeSchema.virtual('fullName').get(function fullName() {
  return `${this.firstName} ${this.lastName}`.trim();
});

employeeSchema.index({ firstName: 'text', lastName: 'text', email: 'text', employeeCode: 'text', designation: 'text' });

module.exports = mongoose.model('Employee', employeeSchema);
