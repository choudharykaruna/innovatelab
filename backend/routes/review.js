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
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

// ── GET reviews for a course ──────────────────────────
router.get('/:courseId', async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where:   { courseId: req.params.courseId },
      include: {
        user: {
          select: {
            id: true, name: true,
            avatar: true, avatarColor: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const avg = reviews.length
      ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)
      : 0;

    const breakdown = [5,4,3,2,1].map(star => ({
      star,
      count: reviews.filter(r => r.rating === star).length,
      pct:   reviews.length
        ? Math.round((reviews.filter(r => r.rating === star).length / reviews.length) * 100)
        : 0,
    }));

    res.json({ reviews, avg, total: reviews.length, breakdown });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── POST review ───────────────────────────────────────
router.post('/:courseId', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating) return res.status(400).json({ error: 'Rating required' });

    // Upsert — update if exists, create if not
    const review = await prisma.review.upsert({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.courseId,
        }
      },
      update: {
        rating,
        comment: comment || '',
      },
      create: {
        courseId: req.params.courseId,
        userId:   req.user.id,
        rating,
        comment: comment || '',
      },
      include: {
        user: {
          select: {
            id: true, name: true,
            avatar: true, avatarColor: true,
          }
        }
      }
    });

    res.status(201).json(review);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DELETE review ─────────────────────────────────────
router.delete('/:courseId', auth, async (req, res) => {
  try {
    const review = await prisma.review.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.courseId,
        }
      }
    });

    if (!review)
      return res.status(404).json({ error: 'Review not found' });

    await prisma.review.delete({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.courseId,
        }
      }
    });

    res.json({ message: 'Review deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;