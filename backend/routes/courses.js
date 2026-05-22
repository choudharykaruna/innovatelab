const express = require('express');
const jwt = require('jsonwebtoken');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');

const router = express.Router();

// Middleware to verify token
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

// ── GET ALL COURSES (public) ─────────────────────────
router.get('/', async (req, res) => {
  try {
    const { level, search } = req.query;
    let query = {};
    if (level)  query.level  = level;
    if (search) query.title  = { $regex: search, $options: 'i' };

    const courses = await Course.find(query).populate('trainerId', 'name avatar avatarColor specialization rating');
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET SINGLE COURSE ────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate('trainerId', 'name avatar avatarColor specialization rating');
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ENROLL IN COURSE ─────────────────────────────────
router.post('/:id/enroll', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const existing = await Enrollment.findOne({ studentId: req.user.id, courseId: req.params.id });
    if (existing) return res.status(409).json({ error: 'Already enrolled' });

    const enrollment = await Enrollment.create({
      studentId:    req.user.id,
      courseId:     course._id,
      totalLessons: course.modules,
    });

    course.enrolled += 1;
    await course.save();

    res.status(201).json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE PROGRESS ──────────────────────────────────
router.patch('/:id/progress', auth, async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({ studentId: req.user.id, courseId: req.params.id });
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

    const { lessonsCompleted } = req.body;
    if (typeof lessonsCompleted === 'number') {
      enrollment.lessonsCompleted = Math.min(lessonsCompleted, enrollment.totalLessons);
      enrollment.progress = Math.round((enrollment.lessonsCompleted / enrollment.totalLessons) * 100);
      if (enrollment.progress >= 100) enrollment.status = 'completed';
      await enrollment.save();
    }

    res.json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: CREATE COURSE ─────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
    const course = await Course.create(req.body);
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: DELETE COURSE ─────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
    await Course.findByIdAndDelete(req.params.id);
    res.json({ message: 'Course deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── ADMIN: ADD LESSON TO COURSE ──────────────────────
router.post('/:id/lessons', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'trainer')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const { title, vimeoUrl, duration, description } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });

    course.lessons.push({ title, vimeoUrl, duration, description });
    course.modules = course.lessons.length;
    await course.save();

    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: DELETE LESSON ─────────────────────────────
router.delete('/:id/lessons/:lessonId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    course.lessons = course.lessons.filter(
      l => l._id.toString() !== req.params.lessonId
    );
    course.modules = course.lessons.length;
    await course.save();

    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── ADD MODULE ───────────────────────────────────────
router.post('/:id/modules', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'trainer')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Module title required' });

    course.courseModules.push({ title, lessons: [] });
    await course.save();
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADD LESSON TO MODULE ─────────────────────────────
router.post('/:id/modules/:moduleId/lessons', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'trainer')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const mod = course.courseModules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ error: 'Module not found' });

    const { title, vimeoUrl, duration, description } = req.body;
    if (!title) return res.status(400).json({ error: 'Lesson title required' });

    mod.lessons.push({ title, vimeoUrl, duration, description });
    course.modules = course.courseModules.reduce((a, m) => a + m.lessons.length, 0);
    await course.save();
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE MODULE ────────────────────────────────────
router.delete('/:id/modules/:moduleId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    course.courseModules = course.courseModules.filter(
      m => m._id.toString() !== req.params.moduleId
    );
    await course.save();
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE LESSON FROM MODULE ────────────────────────
router.delete('/:id/modules/:moduleId/lessons/:lessonId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    const mod = course.courseModules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ error: 'Module not found' });

    mod.lessons = mod.lessons.filter(
      l => l._id.toString() !== req.params.lessonId
    );
    await course.save();
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;