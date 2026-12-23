const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required.'],
      unique: true,
      trim: true,
      maxlength: 80,
    },
    code: {
      type: String,
      required: [true, 'Department code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 12,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    managerName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    budget: {
      type: Number,
      default: 0,
      min: [0, 'Budget cannot be negative.'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);
