require('dotenv').config();
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// ── REGISTER ────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, grade, school, specialization } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: 'Name, email and password are required' });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(409).json({ error: 'Email already registered' });

    const colors = ['#5b4cf5', '#00c9a7', '#f59e0b', '#f43f5e'];
    const avatar = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const user = await User.create({
      name, email, password,
      role: ['student', 'trainer'].includes(role) ? role : 'student',
      grade:          grade || null,
      school:         school || '',
      specialization: specialization || '',
      avatar,
      avatarColor,
    });

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...safeUser } = user.toObject();
    res.status(201).json({ token, user: safeUser });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── LOGIN ────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password' });

    const match = await user.comparePassword(password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...safeUser } = user.toObject();
    res.json({ token, user: safeUser });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;