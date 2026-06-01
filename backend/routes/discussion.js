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

// ── GET all discussions for a course ─────────────────
router.get('/:courseId', async (req, res) => {
  try {
    const discussions = await prisma.discussion.findMany({
      where:   { courseId: req.params.courseId },
      include: {
        user: {
          select: {
            id: true, name: true,
            avatar: true, avatarColor: true, role: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(discussions);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── POST new discussion ───────────────────────────────
router.post('/:courseId', auth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    const discussion = await prisma.discussion.create({
      data: {
        courseId: req.params.courseId,
        userId:   req.user.id,
        message,
      },
      include: {
        user: {
          select: {
            id: true, name: true,
            avatar: true, avatarColor: true, role: true,
          }
        }
      }
    });

    res.status(201).json(discussion);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DELETE discussion ─────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const discussion = await prisma.discussion.findUnique({
      where: { id: req.params.id }
    });
    if (!discussion)
      return res.status(404).json({ error: 'Discussion not found' });

    // Only owner or admin can delete
    if (discussion.userId !== req.user.id && req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Forbidden' });

    await prisma.discussion.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Discussion deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;