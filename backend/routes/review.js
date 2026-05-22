const express = require('express');
const jwt = require('jsonwebtoken');
const Review = require('../models/Review');

const router = express.Router();

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

// GET reviews for a course
router.get('/:courseId', async (req, res) => {
  try {
    const reviews = await Review.find({ courseId: req.params.courseId })
      .populate('userId', 'name avatar avatarColor')
      .sort({ createdAt: -1 });

    const avg = reviews.length
      ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)
      : 0;

    // Star breakdown
    const breakdown = [5,4,3,2,1].map(star => ({
      star,
      count: reviews.filter(r => r.rating === star).length,
      pct:   reviews.length ? Math.round((reviews.filter(r => r.rating === star).length / reviews.length) * 100) : 0,
    }));

    res.json({ reviews, avg, total: reviews.length, breakdown });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST review
router.post('/:courseId', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating) return res.status(400).json({ error: 'Rating required' });

    const existing = await Review.findOne({ courseId: req.params.courseId, userId: req.user.id });
    if (existing) {
      existing.rating  = rating;
      existing.comment = comment || '';
      await existing.save();
      return res.json(existing);
    }

    const review = await Review.create({
      courseId: req.params.courseId,
      userId:   req.user.id,
      rating,
      comment: comment || '',
    });
    res.status(201).json(review);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;