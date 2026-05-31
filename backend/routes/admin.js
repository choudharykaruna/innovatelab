const express = require('express');
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');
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

// ── ADMIN STATS ───────────────────────────────────────
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    const [students, trainers, courses, devices, enrollments, pendingRequests] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'TRAINER' } }),
      prisma.course.count(),
      prisma.device.count(),
      prisma.enrollment.count(),
      prisma.deviceRequest.count({ where: { status: 'pending' } }),
    ]);

    const recentStudents = await prisma.user.findMany({
      where:   { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      take:    5,
      select: {
        id: true, name: true, avatar: true,
        avatarColor: true, grade: true,
        school: true, createdAt: true,
      }
    });

    res.json({ students, trainers, courses, devices, enrollments, pendingRequests, recentStudents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PUBLIC STATS — no auth ────────────────────────────
router.get('/stats-public', async (req, res) => {
  try {
    const [students, courses, enrollments] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.course.count(),
      prisma.enrollment.count(),
    ]);
    res.json({ students, courses, enrollments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL USERS ─────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { role } = req.query;

    // Check if admin
    const header = req.headers.authorization;
    let isAdmin  = false;
    if (header) {
      try {
        const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
        isAdmin = decoded.role === 'ADMIN';
      } catch {}
    }

    // Public can only see trainers
    if (!isAdmin && role !== 'trainer') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const users = await prisma.user.findMany({
      where: role ? { role: role.toUpperCase() } : {},
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true,
        role: true, grade: true, school: true,
        specialization: true, avatar: true,
        avatarColor: true, rating: true,
        bio: true, experience: true,
        phone: true, isVerified: true,
        createdAt: true, status: true,
        trainerId: true,
      }
    });

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE USER ───────────────────────────────────────
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.user.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE USER (admin) ───────────────────────────────
router.patch('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    const allowed = [
      'name','phone','gender','grade','school','specialization',
      'bio','experience','status','role','isVerified','avatarColor'
    ];
    const data = {};
    allowed.forEach(key => {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    });

    if (data.role) data.role = data.role.toUpperCase();

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true, name: true, email: true,
        role: true, grade: true, school: true,
        avatar: true, avatarColor: true,
        isVerified: true, status: true,
      }
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY ENROLLMENTS (student) ──────────────────────
router.get('/my-enrollments', auth, async (req, res) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user.id },
      include: {
        course: {
          include: { lessons: true }
        }
      }
    });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL ENROLLMENTS (admin/trainer) ───────────────
router.get('/enrollments', auth, async (req, res) => {
  try {
    if (req.user.role === 'STUDENT')
      return res.status(403).json({ error: 'Forbidden' });

    const enrollments = await prisma.enrollment.findMany({
      include: {
        user: {
          select: {
            id: true, name: true, avatar: true,
            avatarColor: true, grade: true, school: true,
          }
        },
        course: {
          select: {
            id: true, title: true, tag: true, emoji: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ANNOUNCEMENTS ─────────────────────────────────────
router.get('/announcements', async (req, res) => {
  try {
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(announcements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/announcements', auth, adminOnly, async (req, res) => {
  try {
    const { title, body, type } = req.body;
    if (!title || !body)
      return res.status(400).json({ error: 'Title and body required' });

    const announcement = await prisma.announcement.create({
      data: { title, body, type: type || 'general' }
    });
    res.status(201).json(announcement);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/announcements/:id', auth, adminOnly, async (req, res) => {
  try {
    await prisma.announcement.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Announcement deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE COURSE ─────────────────────────────────────
router.patch('/courses/:id', auth, adminOnly, async (req, res) => {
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

// ── GET OWN PROFILE ───────────────────────────────────
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, name: true, email: true,
        role: true, grade: true, school: true,
        specialization: true, bio: true,
        experience: true, phone: true,
        gender: true, qualification: true,
        avatar: true, avatarColor: true,
        isVerified: true, rating: true,
        students: true, trainerId: true,
        status: true, createdAt: true,
      }
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── UPDATE OWN PROFILE ────────────────────────────────
router.patch('/profile', auth, async (req, res) => {
  try {
    const allowed = [
      'name','phone','gender','dateOfBirth','bloodGroup',
      'address','permanentAddress','panNumber','qualification',
      'fatherName','motherName','maritalStatus','languages',
      'status','notes','specialization','bio','experience',
      'epfNo','basicSalary','contractType','workShift',
      'workLocation','accountName','accountNumber','bankName',
      'ifscCode','branchName','school','grade'
    ];

    const data = {};
    allowed.forEach(key => {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    });

    // Handle password change
    if (req.body.newPassword) {
      if (req.body.newPassword !== req.body.confirmPassword)
        return res.status(400).json({ error: 'Passwords do not match' });
      if (req.body.newPassword.length < 8)
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
      data.password = await bcrypt.hash(req.body.newPassword, 10);
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: {
        id: true, name: true, email: true,
        role: true, grade: true, school: true,
        specialization: true, bio: true,
        experience: true, phone: true,
        gender: true, qualification: true,
        avatar: true, avatarColor: true,
        isVerified: true, status: true,
      }
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;