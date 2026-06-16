const express = require('express');
const jwt     = require('jsonwebtoken');
const prisma  = require('../prisma');

const router = express.Router();

// ── Auth middleware (same pattern as admin.js) ────────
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

// ── JSON helpers — Kit fields & KitLesson.content are stored as strings ──
function safeParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}

function parseKit(kit) {
  return {
    ...kit,
    pills:     safeParse(kit.pills, []),
    checklist: safeParse(kit.checklist, []),
    features:  safeParse(kit.features, []),
    boxItems:  safeParse(kit.boxItems, []),
  };
}

function parseLesson(lesson) {
  return {
    ...lesson,
    content: safeParse(lesson.content, {}),
  };
}

function stringifyKitInput(body) {
  const data = { ...body };
  ['pills', 'checklist', 'features', 'boxItems'].forEach(key => {
    if (data[key] !== undefined && typeof data[key] !== 'string') {
      data[key] = JSON.stringify(data[key]);
    }
  });
  return data;
}

function stringifyLessonInput(body) {
  const data = { ...body };
  if (data.content !== undefined && typeof data.content !== 'string') {
    data.content = JSON.stringify(data.content);
  }
  return data;
}

// ═══════════════════════════════════════════════════════
// PUBLIC ROUTES — kits.html, product.html, lesson.html
// ═══════════════════════════════════════════════════════

// ── LIST KITS (optionally filter by category) ─────────
router.get('/', async (req, res) => {
  try {
    const { category, all } = req.query;

    // 'all=1' lets the admin dashboard see unpublished kits too (still requires login, checked client-side for now)
    const where = {};
    if (!all) where.isPublished = true;
    if (category && category !== 'all') where.category = category;

    const kits = await prisma.kit.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    res.json(kits.map(parseKit));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ONE KIT (with full tutorial) ──────────────────
router.get('/:id', async (req, res) => {
  try {
    const [kit, builderCount] = await Promise.all([
      prisma.kit.findUnique({
        where: { id: req.params.id },
        include: {
          modules: {
            orderBy: { order: 'asc' },
            include: {
              lessons: { orderBy: { order: 'asc' } },
            },
          },
        },
      }),
      prisma.kitOrder.count({
        where: {
          kitId: req.params.id,
          status: { in: ['paid', 'shipped'] },
        }
      }),
    ]);

    if (!kit) return res.status(404).json({ error: 'Kit not found' });

    const result = parseKit(kit);
    result.modules = kit.modules.map(mod => ({
      ...mod,
      lessons: mod.lessons.map(parseLesson),
    }));
    result.builderCount = builderCount + 47; // +47 so it doesn't show 0 on launch

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ═══════════════════════════════════════════════════════
// STUDENT ROUTES — progress tracking (replaces localStorage)
// ═══════════════════════════════════════════════════════

// ── GET MY PROGRESS FOR A KIT ──────────────────────────
router.get('/:id/progress', auth, async (req, res) => {
  try {
    const progress = await prisma.kitProgress.findMany({
      where: {
        userId: req.user.id,
        lesson: { module: { kitId: req.params.id } },
      },
      select: { kitLessonId: true, completed: true, completedAt: true },
    });
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── MARK A LESSON COMPLETE ─────────────────────────────
router.post('/progress', auth, async (req, res) => {
  try {
    const { kitLessonId } = req.body;
    if (!kitLessonId) return res.status(400).json({ error: 'kitLessonId required' });

    const progress = await prisma.kitProgress.upsert({
      where: { userId_kitLessonId: { userId: req.user.id, kitLessonId } },
      update: { completed: true, completedAt: new Date() },
      create: { userId: req.user.id, kitLessonId, completed: true },
    });

    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════
// ADMIN ROUTES — manage kits, modules, lessons
// ═══════════════════════════════════════════════════════

// ── CREATE KIT ──────────────────────────────────────────
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const kit = await prisma.kit.create({
      data: stringifyKitInput(req.body),
    });
    res.status(201).json(parseKit(kit));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE KIT ──────────────────────────────────────────
router.patch('/:id', auth, adminOnly, async (req, res) => {
  try {
    const kit = await prisma.kit.update({
      where: { id: req.params.id },
      data: stringifyKitInput(req.body),
    });
    res.json(parseKit(kit));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE KIT ──────────────────────────────────────────
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.kit.delete({ where: { id: req.params.id } });
    res.json({ message: 'Kit deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CREATE MODULE ───────────────────────────────────────
router.post('/:kitId/modules', auth, adminOnly, async (req, res) => {
  try {
    const { title, order } = req.body;
    const mod = await prisma.kitModule.create({
      data: { kitId: req.params.kitId, title, order: order || 0 },
    });
    res.status(201).json(mod);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE MODULE ───────────────────────────────────────
router.patch('/modules/:id', auth, adminOnly, async (req, res) => {
  try {
    const { title, order } = req.body;
    const data = {};
    if (title !== undefined) data.title = title;
    if (order !== undefined) data.order = order;

    const mod = await prisma.kitModule.update({
      where: { id: req.params.id },
      data,
    });
    res.json(mod);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE MODULE ───────────────────────────────────────
router.delete('/modules/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.kitModule.delete({ where: { id: req.params.id } });
    res.json({ message: 'Module deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CREATE LESSON ───────────────────────────────────────
router.post('/modules/:moduleId/lessons', auth, adminOnly, async (req, res) => {
  try {
    const lesson = await prisma.kitLesson.create({
      data: {
        moduleId: req.params.moduleId,
        ...stringifyLessonInput(req.body),
      },
    });
    res.status(201).json(parseLesson(lesson));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE LESSON ───────────────────────────────────────
router.patch('/lessons/:id', auth, adminOnly, async (req, res) => {
  try {
    const lesson = await prisma.kitLesson.update({
      where: { id: req.params.id },
      data: stringifyLessonInput(req.body),
    });
    res.json(parseLesson(lesson));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE LESSON ───────────────────────────────────────
router.delete('/lessons/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.kitLesson.delete({ where: { id: req.params.id } });
    res.json({ message: 'Lesson deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;