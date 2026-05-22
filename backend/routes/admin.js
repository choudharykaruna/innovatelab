const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Device = require('../models/Device');
const DeviceRequest = require('../models/DeviceRequest');
const Announcement = require('../models/Announcement');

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

// ── ADMIN STATS ──────────────────────────────────────
router.get('/stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });

    const [students, trainers, courses, devices, enrollments, pendingRequests] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'trainer' }),
      Course.countDocuments(),
      Device.countDocuments(),
      Enrollment.countDocuments(),
      DeviceRequest.countDocuments({ status: 'pending' }),
    ]);

    const recentStudents = await User.find({ role: 'student' })
      .sort({ createdAt: -1 }).limit(5).select('name avatar avatarColor grade school createdAt');

    res.json({ students, trainers, courses, devices, enrollments, pendingRequests, recentStudents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL USERS ────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { role } = req.query;

    // Public can only see trainers
    const header = req.headers.authorization;
    let isAdmin  = false;
    if (header) {
      try {
        const jwt     = require('jsonwebtoken');
        const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
        isAdmin = decoded.role === 'admin';
      } catch {}
    }

    if (!isAdmin && role !== 'trainer') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    let query = {};
    if (role) query.role = role;
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY ENROLLMENTS (student) ─────────────────────
router.get('/my-enrollments', auth, async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user.id })
      .populate('courseId');
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL ENROLLMENTS (admin/trainer) ──────────────
router.get('/enrollments', auth, async (req, res) => {
  try {
    if (req.user.role === 'student') return res.status(403).json({ error: 'Forbidden' });
    const enrollments = await Enrollment.find()
      .populate('studentId', 'name avatar avatarColor grade school')
      .populate('courseId', 'title tag emoji');
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ANNOUNCEMENTS ────────────────────────────────────
router.get('/announcements', async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.json(announcements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/announcements', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
    const { title, body, type } = req.body;
    if (!title || !body) return res.status(400).json({ error: 'Title and body required' });
    const announcement = await Announcement.create({ title, body, type: type || 'general' });
    res.status(201).json(announcement);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── DELETE USER (admin only) ─────────────────────────
router.delete('/users/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE COURSE (assign trainer) ───────────────────
router.patch('/courses/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
    const Course = require('../models/Course');
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    ).populate('trainerId', 'name avatar avatarColor specialization rating');
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── UPDATE OWN PROFILE ───────────────────────────────
router.patch('/profile', auth, async (req, res) => {
  try {
    const allowed = [
      'name','phone','gender','dateOfBirth','bloodGroup','address',
      'permanentAddress','panNumber','qualification','fatherName',
      'motherName','maritalStatus','languages','status','notes',
      'specialization','bio','experience','epfNo','basicSalary',
      'contractType','workShift','workLocation','accountName',
      'accountNumber','bankName','ifscCode','branchName','school','grade'
    ];
    const updates = {};
    allowed.forEach(key => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    // Handle password change
    if (req.body.newPassword) {
      if (req.body.newPassword !== req.body.confirmPassword)
        return res.status(400).json({ error: 'Passwords do not match' });
      const user = await User.findById(req.user.id);
      user.password = req.body.newPassword;
      await user.save();
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ── GET OWN PROFILE ──────────────────────────────────
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Public stats — no auth required
router.get('/stats-public', async (req, res) => {
  try {
    const [students, courses, enrollments] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      require('../models/Course').countDocuments(),
      require('../models/Enrollment').countDocuments(),
    ]);
    res.json({ students, courses, enrollments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;