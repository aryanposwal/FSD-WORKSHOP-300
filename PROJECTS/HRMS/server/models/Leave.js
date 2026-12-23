const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee is required.'],
    },
    leaveType: {
      type: String,
      enum: ['Annual', 'Sick', 'Casual', 'Unpaid'],
      required: [true, 'Leave type is required.'],
    },
    startDate: {
      type: String, // YYYY-MM-DD
      required: [true, 'Start date is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format.'],
    },
    endDate: {
      type: String, // YYYY-MM-DD
      required: [true, 'End date is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format.'],
    },
    days: {
      type: Number,
      required: true,
      min: [1, 'Leave must be at least 1 day.'],
    },
    reason: {
      type: String,
      required: [true, 'Reason is required.'],
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    adminComment: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
  },
  { timestamps: true }
);

leaveSchema.index({ employee: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Leave', leaveSchema);
