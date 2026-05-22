const express = require('express');
const jwt = require('jsonwebtoken');
const LiveClass = require('../models/LiveClass');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const Course = require('../models/Course');

const router = express.Router();

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ── GET ALL LIVE CLASSES ─────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    let query = {};

    // Trainer sees only their classes
    if (req.user.role === 'trainer') {
      query.trainerId = req.user.id;
    }

    const classes = await LiveClass.find(query)
      .populate('trainerId', 'name avatar avatarColor specialization')
      .populate('courseId', 'title emoji')
      .sort({ date: 1 });

    // Auto-update status based on time
    const now = new Date();
    for (const cls of classes) {
      const classTime = new Date(cls.date);
      const endTime   = new Date(classTime.getTime() + 60 * 60 * 1000);
      if (cls.status === 'upcoming' && classTime <= now && now <= endTime) {
        cls.status = 'live';
        await cls.save();
      } else if (cls.status !== 'cancelled' && now > endTime && cls.status !== 'completed') {
        cls.status = 'completed';
        await cls.save();
      }
    }

    res.json(classes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CREATE LIVE CLASS ────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Trainers only' });

    const { title, description, courseId, date, duration, joinLink } = req.body;
    if (!title || !date || !joinLink)
      return res.status(400).json({ error: 'Title, date and join link are required' });

    const liveClass = await LiveClass.create({
      title, description,
      trainerId: req.user.id,
      courseId:  courseId || null,
      date:      new Date(date),
      duration:  duration || '60 min',
      joinLink,
    });

    // Auto-notify students via announcement
    const trainer = await User.findById(req.user.id);
    const dateStr = new Date(date).toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const timeStr = new Date(date).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit'
    });

    await Announcement.create({
      title: `🔴 Live Class: ${title}`,
      body:  `${trainer.name} has scheduled a live class on "${title}" on ${dateStr} at ${timeStr}. Duration: ${duration || '60 min'}. Join using the link in your dashboard.`,
      type:  'event',
    });

    const populated = await LiveClass.findById(liveClass._id)
      .populate('trainerId', 'name avatar avatarColor specialization')
      .populate('courseId', 'title emoji');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE LIVE CLASS ────────────────────────────────
router.patch('/:id', auth, async (req, res) => {
  try {
    const cls = await LiveClass.findById(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    if (cls.trainerId.toString() !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    Object.assign(cls, req.body);
    await cls.save();
    res.json(cls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE LIVE CLASS ────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const cls = await LiveClass.findById(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    if (cls.trainerId.toString() !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    await LiveClass.findByIdAndDelete(req.params.id);
    res.json({ message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── MARK ATTENDANCE ──────────────────────────────────
router.post('/:id/attend', auth, async (req, res) => {
  try {
    const cls = await LiveClass.findById(req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    if (!cls.attendees.includes(req.user.id)) {
      cls.attendees.push(req.user.id);
      await cls.save();
    }
    res.json({ message: 'Attendance marked' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;