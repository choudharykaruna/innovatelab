const express = require('express');
const jwt     = require('jsonwebtoken');
const prisma  = require('../prisma');

const router = express.Router();

// ── Auth middleware ───────────────────────────────────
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

function trainerOrAdmin(req, res, next) {
  if (!['ADMIN', 'TRAINER'].includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });
  next();
}

// ── GET ALL COURSES (public) ──────────────────────────
router.get('/', async (req, res) => {
  try {
    const { level, search } = req.query;

    const courses = await prisma.course.findMany({
      where: {
        ...(level  ? { level }                                        : {}),
        ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: {
        lessons: {
          orderBy: { order: 'asc' }
        },
        _count: {
          select: { enrollments: true, reviews: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Attach trainer info
    const coursesWithTrainer = await Promise.all(courses.map(async (course) => {
      let trainer = null;
      if (course.trainerId) {
        trainer = await prisma.user.findUnique({
          where: { id: course.trainerId },
          select: { id: true, name: true, avatar: true, avatarColor: true, specialization: true, rating: true }
        });
      }
      return { ...course, trainer };
    }));

    res.json(coursesWithTrainer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET SINGLE COURSE ─────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
  where: { id: req.params.id },
  include: {
    lessons: { orderBy: { order: 'asc' } },
    courseModules: {
      orderBy: { order: 'asc' },
      include: {
        lessons: { orderBy: { order: 'asc' } }
      }
    },
    reviews: {
          include: {
            user: {
              select: { id: true, name: true, avatar: true, avatarColor: true }
            }
          }
        },
        _count: {
          select: { enrollments: true }
        }
      }
    });

    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Get trainer
    let trainer = null;
    if (course.trainerId) {
      trainer = await prisma.user.findUnique({
        where: { id: course.trainerId },
        select: { id: true, name: true, avatar: true, avatarColor: true, specialization: true, rating: true, bio: true }
      });
    }

    res.json({ ...course, trainer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ENROLL IN COURSE ──────────────────────────────────
router.post('/:id/enroll', auth, async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Check already enrolled
    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.id,
        }
      }
    });
    if (existing) return res.status(409).json({ error: 'Already enrolled' });

    const enrollment = await prisma.enrollment.create({
      data: {
        userId:   req.user.id,
        courseId: req.params.id,
        progress: 0,
        status:   'active',
      }
    });

    res.status(201).json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE PROGRESS ───────────────────────────────────
router.patch('/:id/progress', auth, async (req, res) => {
  try {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.id,
        }
      }
    });
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

  const { progress, lessonsCompleted } = req.body;
const newProgress = Math.min(Math.max(0, progress), 100);

const updated = await prisma.enrollment.update({
  where: {
    userId_courseId: {
      userId:   req.user.id,
      courseId: req.params.id,
    }
  },
  data: {
    progress:         newProgress,
    lessonsCompleted: lessonsCompleted ?? 0,
    status:           newProgress >= 100 ? 'completed' : 'active',
  }
});

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY ENROLLMENTS ────────────────────────────────
router.get('/my/enrollments', auth, async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user.id },
      include: {
        course: {
          include: {
            lessons: true,
            _count: { select: { enrollments: true } }
          }
        }
      }
    });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: CREATE COURSE ──────────────────────────────
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const {
      title, description, price, emoji,
      tag, level, thumbnail, trainerId, isPublished,
      image, thumb, duration, modules
    } = req.body;

    if (!title) return res.status(400).json({ error: 'Title is required' });

    const course = await prisma.course.create({
      data: {
        title,
        description: description || '',
        price:       price       || 999,
        emoji:       emoji       || '🤖',
        tag:         tag         || '',
        level:       level       || 'Beginner',
        thumbnail:   thumbnail   || '',
        trainerId:   trainerId   || '',
        isPublished: isPublished || false,
        image:       image       || '',
        thumb:       thumb       || 'purple',
        duration:    duration    || '8 weeks',
        modules:     modules     || 10,
      }
    });

    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── ADMIN: UPDATE COURSE ──────────────────────────────
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const course = await prisma.course.update({
      where: { id: req.params.id },
      data:  req.body,
    });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: DELETE COURSE ──────────────────────────────
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.course.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Course deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADD LESSON TO COURSE ──────────────────────────────
router.post('/:id/lessons', auth, trainerOrAdmin, async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const { title, videoUrl, order } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });

    // Get current lesson count for order
    const lessonCount = await prisma.lesson.count({
      where: { courseId: req.params.id }
    });

    const lesson = await prisma.lesson.create({
      data: {
        courseId: req.params.id,
        title,
        videoUrl: videoUrl || '',
        order:    order    || lessonCount + 1,
      }
    });

    res.status(201).json(lesson);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE LESSON ─────────────────────────────────────
router.delete('/:id/lessons/:lessonId', auth, adminOnly, async (req, res) => {
  try {
    await prisma.lesson.delete({
      where: { id: req.params.lessonId }
    });
    res.json({ message: 'Lesson deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE LESSON ─────────────────────────────────────
router.put('/:id/lessons/:lessonId', auth, trainerOrAdmin, async (req, res) => {
  try {
    const lesson = await prisma.lesson.update({
      where: { id: req.params.lessonId },
      data:  req.body,
    });
    res.json(lesson);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADD MODULE TO COURSE ──────────────────────────────
router.post('/:id/modules', auth, trainerOrAdmin, async (req, res) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: req.params.id }
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Module title required' });

    const module = await prisma.courseModule.create({
      data: {
        courseId: req.params.id,
        title,
      }
    });

    res.status(201).json(module);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE MODULE ─────────────────────────────────────
router.delete('/:id/modules/:moduleId', auth, adminOnly, async (req, res) => {
  try {
    await prisma.courseModule.delete({
      where: { id: req.params.moduleId }
    });
    res.json({ message: 'Module deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADD LESSON TO MODULE ──────────────────────────────
router.post('/:id/modules/:moduleId/lessons', auth, trainerOrAdmin, async (req, res) => {
  try {
    const { title, duration, vimeoUrl } = req.body;
    if (!title) return res.status(400).json({ error: 'Lesson title required' });

    const lesson = await prisma.moduleLesson.create({
      data: {
        moduleId: req.params.moduleId,
        title,
        duration:  duration  || '',
        vimeoUrl:  vimeoUrl  || '',
      }
    });

    res.status(201).json(lesson);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE MODULE LESSON ──────────────────────────────
router.delete('/:id/modules/:moduleId/lessons/:lessonId', auth, adminOnly, async (req, res) => {
  try {
    await prisma.moduleLesson.delete({
      where: { id: req.params.lessonId }
    });
    res.json({ message: 'Lesson deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;