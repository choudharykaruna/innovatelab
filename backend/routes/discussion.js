const express = require('express');
const jwt = require('jsonwebtoken');
const Discussion = require('../models/Discussion');
const User = require('../models/User');

const router = express.Router();

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

// GET all discussions for a course
router.get('/:courseId', async (req, res) => {
  try {
    const discussions = await Discussion.find({ courseId: req.params.courseId })
      .populate('userId', 'name avatar avatarColor role')
      .sort({ createdAt: -1 });
    res.json(discussions);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST new discussion
router.post('/:courseId', auth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });
    const discussion = await Discussion.create({
      courseId: req.params.courseId,
      userId:   req.user.id,
      message,
    });
    const populated = await Discussion.findById(discussion._id)
      .populate('userId', 'name avatar avatarColor role');
    res.status(201).json(populated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;