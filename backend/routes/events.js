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

function adminOnly(req, res, next) {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Admins only' });
  next();
}

// ── GET EVENTS ────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { all } = req.query;

    let isAdmin = false;
    const header = req.headers.authorization;
    if (header) {
      try {
        const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
        isAdmin = decoded.role === 'ADMIN';
      } catch {}
    }

    const events = await prisma.event.findMany({
      where:   (all === 'true' && isAdmin) ? {} : { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CREATE EVENT (admin) ──────────────────────────────
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const {
      title, type, emoji, bgColor,
      date, mode, location,
      rating, reviews, registered,
      desc, features, link, image
    } = req.body;

    if (!title) return res.status(400).json({ error: 'Title is required' });

    const event = await prisma.event.create({
      data: {
        title,
        type:       type       || 'workshop',
        emoji:      emoji      || '🎯',
        image:      image      || '',
        bgColor:    bgColor    || '#0d1117',
        date:       date       || '',
        mode:       mode       || 'Online',
        location:   location   || '',
        rating:     rating     || 5.0,
        reviews:    reviews    || 0,
        registered: registered || '',
        desc:       desc       || '',
        features:   features   || '',
        link:       link       || '',
      }
    });

    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE EVENT (admin) ──────────────────────────────
router.patch('/:id', auth, adminOnly, async (req, res) => {
  try {
    const event = await prisma.event.update({
      where: { id: req.params.id },
      data:  req.body,
    });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE EVENT (admin) ──────────────────────────────
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.event.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;