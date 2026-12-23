const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      maxlength: 140,
    },
    content: {
      type: String,
      required: [true, 'Content is required.'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['General', 'Policy', 'Event', 'Holiday', 'Urgent'],
      default: 'General',
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Announcement', announcementSchema);
