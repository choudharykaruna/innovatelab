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

// ── LOG ACTIVITY ──────────────────────────────────────
router.post('/log', auth, async (req, res) => {
  try {
    const { action, meta } = req.body;
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: action || 'general',
        meta:   meta   || '',
      }
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET TODAY'S HOURLY ACTIVITY ───────────────────────
router.get('/today', auth, async (req, res) => {
  try {
    const now   = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    const logs = await prisma.activityLog.findMany({
      where: {
        userId:    req.user.id,
        createdAt: { gte: start, lte: end },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by hour — 24 slots
    const hours = Array(24).fill(0);
    logs.forEach(log => {
      const hour = new Date(log.createdAt).getHours();
      hours[hour]++;
    });

    // Most active hour
    const maxVal     = Math.max(...hours);
    const maxHour    = hours.indexOf(maxVal);
    const formatHour = (h) => {
      if (h === 0)  return '12 AM';
      if (h < 12)   return `${h} AM`;
      if (h === 12) return '12 PM';
      return `${h - 12} PM`;
    };

    // Estimate total time (avg 3 min per action)
    const totalMins  = logs.length * 3;
    const totalHours = Math.floor(totalMins / 60);
    const remMins    = totalMins % 60;
    const totalTime  = totalHours > 0
      ? `${totalHours}h ${remMins}m`
      : `${remMins}m`;

    res.json({
      hours,
      mostActive: maxVal > 0
        ? `${formatHour(maxHour)} - ${formatHour(maxHour + 1)}`
        : 'No activity yet',
      totalTime: totalMins > 0 ? totalTime : '0m',
      totalActions: logs.length,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET WEEKLY ACTIVITY ───────────────────────────────
router.get('/week', auth, async (req, res) => {
  try {
    const now   = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);

    const logs = await prisma.activityLog.findMany({
      where: {
        userId:    req.user.id,
        createdAt: { gte: start },
      },
    });

    // Group by day — last 7 days
    const days = Array(7).fill(0);
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const result   = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayLogs = logs.filter(l => {
        const ld = new Date(l.createdAt);
        return ld.toDateString() === d.toDateString();
      });
      result.push({
        day:     dayNames[d.getDay()],
        count:   dayLogs.length,
        minutes: dayLogs.length * 3,
      });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;