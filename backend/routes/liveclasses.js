const express = require('express');
const jwt     = require('jsonwebtoken');
const prisma  = require('../prisma');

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

// ── GET ALL LIVE CLASSES ──────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const where = req.user.role === 'TRAINER'
      ? { trainerId: req.user.id }
      : {};

    const classes = await prisma.liveClass.findMany({
      where,
      orderBy: { date: 'asc' }
    });

    // Auto-update status based on time
    const now     = new Date();
    const updated = await Promise.all(classes.map(async (cls) => {
      const classTime = new Date(cls.date);
      const endTime   = new Date(classTime.getTime() + 60 * 60 * 1000);

      let newStatus = cls.status;

      if (cls.status === 'upcoming' && classTime <= now && now <= endTime) {
        newStatus = 'live';
      } else if (cls.status !== 'cancelled' && now > endTime && cls.status !== 'completed') {
        newStatus = 'completed';
      }

      if (newStatus !== cls.status) {
        return prisma.liveClass.update({
          where: { id: cls.id },
          data:  { status: newStatus }
        });
      }
      return cls;
    }));

    // Attach trainer and course info
    const result = await Promise.all(updated.map(async (cls) => {
      const [trainer, course] = await Promise.all([
        cls.trainerId ? prisma.user.findUnique({
          where:  { id: cls.trainerId },
          select: { id: true, name: true, avatar: true, avatarColor: true, specialization: true }
        }) : null,
        cls.courseId ? prisma.course.findUnique({
          where:  { id: cls.courseId },
          select: { id: true, title: true, emoji: true }
        }) : null,
      ]);
      return { ...cls, trainer, course };
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CREATE LIVE CLASS ─────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (!['TRAINER', 'ADMIN'].includes(req.user.role))
      return res.status(403).json({ error: 'Trainers only' });

    const { title, description, courseId, date, duration, joinLink } = req.body;
    if (!title || !date || !joinLink)
      return res.status(400).json({ error: 'Title, date and join link are required' });

    const liveClass = await prisma.liveClass.create({
      data: {
        title,
        description: description || '',
        trainerId:   req.user.id,
        courseId:    courseId    || '',
        date:        new Date(date),
        joinLink,
        status:      'upcoming',
      }
    });

    // Auto-notify students via announcement
    const trainer = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    const dateStr = new Date(date).toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const timeStr = new Date(date).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit'
    });

    await prisma.announcement.create({
      data: {
        title: `🔴 Live Class: ${title}`,
        body:  `${trainer.name} has scheduled a live class on "${title}" on ${dateStr} at ${timeStr}. Duration: ${duration || '60 min'}. Join using the link in your dashboard.`,
        type:  'event',
      }
    });

    // Return with trainer info
    const course = courseId ? await prisma.course.findUnique({
      where:  { id: courseId },
      select: { id: true, title: true, emoji: true }
    }) : null;

    res.status(201).json({
      ...liveClass,
      trainer: {
        id:             trainer.id,
        name:           trainer.name,
        avatar:         trainer.avatar,
        avatarColor:    trainer.avatarColor,
        specialization: trainer.specialization,
      },
      course,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE LIVE CLASS ─────────────────────────────────
router.patch('/:id', auth, async (req, res) => {
  try {
    const cls = await prisma.liveClass.findUnique({
      where: { id: req.params.id }
    });
    if (!cls)
      return res.status(404).json({ error: 'Class not found' });
    if (cls.trainerId !== req.user.id && req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Forbidden' });

    const allowed = ['title','description','date','joinLink','status','courseId'];
    const data    = {};
    allowed.forEach(key => {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    });
    if (data.date) data.date = new Date(data.date);

    const updated = await prisma.liveClass.update({
      where: { id: req.params.id },
      data,
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE LIVE CLASS ─────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const cls = await prisma.liveClass.findUnique({
      where: { id: req.params.id }
    });
    if (!cls)
      return res.status(404).json({ error: 'Class not found' });
    if (cls.trainerId !== req.user.id && req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Forbidden' });

    await prisma.liveClass.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;