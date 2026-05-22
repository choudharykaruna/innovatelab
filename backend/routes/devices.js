const express = require('express');
const jwt = require('jsonwebtoken');
const Device = require('../models/Device');
const DeviceRequest = require('../models/DeviceRequest');
const User = require('../models/User');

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

// ── GET ALL DEVICES ──────────────────────────────────
// Admin sees all, Student sees all available + their issued device
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const devices = await Device.find().populate('issuedTo', 'name avatar grade school');
      return res.json(devices);
    }

    // Students see all devices (to know what's available)
    const devices = await Device.find().populate('issuedTo', 'name avatar');
    res.json(devices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY ISSUED DEVICE ─────────────────────────────
router.get('/mine', auth, async (req, res) => {
  try {
    const device = await Device.findOne({ issuedTo: req.user.id });
    res.json(device || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── STUDENT: REQUEST DEVICE ──────────────────────────
router.post('/request', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student')
      return res.status(403).json({ error: 'Students only' });

    const { deviceId, reason } = req.body;
    if (!deviceId) return res.status(400).json({ error: 'Device ID required' });

    const device = await Device.findById(deviceId);
    if (!device) return res.status(404).json({ error: 'Device not found' });
    if (device.status !== 'available')
      return res.status(400).json({ error: 'Device is not available' });

    // Check if student already has a pending request
    const existing = await DeviceRequest.findOne({
      studentId: req.user.id,
      status: 'pending',
    });
    if (existing)
      return res.status(409).json({ error: 'You already have a pending request' });

    // Check if student already has an issued device
    const issued = await Device.findOne({ issuedTo: req.user.id });
    if (issued)
      return res.status(409).json({ error: 'You already have a device issued' });

    const request = await DeviceRequest.create({
      studentId:  req.user.id,
      deviceId:   deviceId,
      deviceType: device.name,
      reason:     reason || '',
    });

    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL REQUESTS — admin only ────────────────────
router.get('/requests', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Admins only' });

    const requests = await DeviceRequest.find()
      .populate('studentId', 'name avatar avatarColor grade school')
      .populate('deviceId',  'name code condition status')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: APPROVE / REJECT REQUEST ──────────────────
router.patch('/requests/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Admins only' });

    const { status } = req.body;
    const request = await DeviceRequest.findById(req.params.id)
      .populate('deviceId');

    if (!request) return res.status(404).json({ error: 'Request not found' });

    request.status = status;
    await request.save();

    if (status === 'approved' && request.deviceId) {
      const device = await Device.findById(request.deviceId._id);
      if (device && device.status === 'available') {
        device.issuedTo = request.studentId;
        device.status   = 'issued';
        device.dueDate  = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await device.save();
      }
    }

    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: ADD DEVICE ────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Admins only' });

    const device = await Device.create(req.body);
    res.status(201).json(device);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: DELETE DEVICE ─────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ error: 'Admins only' });

    await Device.findByIdAndDelete(req.params.id);
    res.json({ message: 'Device deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;