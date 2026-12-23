const express = require('express');
const Announcement = require('../models/Announcement');
const { protect, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// GET /api/announcements
router.get(
  '/',
  protect,
  asyncHandler(async (_req, res) => {
    const announcements = await Announcement.find()
      .sort({ pinned: -1, createdAt: -1 })
      .populate('author', 'name role');
    res.json({ announcements });
  })
);

// POST /api/announcements
router.post(
  '/',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const { title, content, category, pinned } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required.' });
    }

    const announcement = await Announcement.create({
      title: String(title).trim(),
      content: String(content).trim(),
      category: category || 'General',
      pinned: Boolean(pinned),
      author: req.user._id,
    });

    const populated = await Announcement.findById(announcement._id).populate(
      'author',
      'name role'
    );
    res.status(201).json({ announcement: populated });
  })
);

// PUT /api/announcements/:id
router.put(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const { title, content, category, pinned } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = String(title).trim();
    if (content !== undefined) updates.content = String(content).trim();
    if (category !== undefined) updates.category = category;
    if (pinned !== undefined) updates.pinned = Boolean(pinned);

    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('author', 'name role');

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }
    res.json({ announcement });
  })
);

// DELETE /api/announcements/:id
router.delete(
  '/:id',
  protect,
  authorize('admin', 'hr'),
  asyncHandler(async (req, res) => {
    const deleted = await Announcement.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }
    res.json({ message: 'Announcement deleted.' });
  })
);

module.exports = router;
