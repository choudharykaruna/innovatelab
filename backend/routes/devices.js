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

// ── GET ALL DEVICES ───────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const devices = await prisma.device.findMany({
      include: {
        requests: {
          where:   { status: 'approved' },
          include: {
            student: {
              select: {
                id: true, name: true, avatar: true,
                avatarColor: true, grade: true, school: true,
              }
            }
          },
          take: 1,
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(devices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY ISSUED DEVICE ──────────────────────────────
router.get('/mine', auth, async (req, res) => {
  try {
    const request = await prisma.deviceRequest.findFirst({
      where: {
        studentId: req.user.id,
        status:    'approved',
      },
      include: {
        device: true
      }
    });
    res.json(request?.device || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── STUDENT: REQUEST DEVICE ───────────────────────────
router.post('/request', auth, async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT')
      return res.status(403).json({ error: 'Students only' });

    const { deviceId, reason } = req.body;
    if (!deviceId)
      return res.status(400).json({ error: 'Device ID required' });

    // Check device exists and available
    const device = await prisma.device.findUnique({
      where: { id: deviceId }
    });
    if (!device)
      return res.status(404).json({ error: 'Device not found' });
    if (device.status !== 'available')
      return res.status(400).json({ error: 'Device is not available' });

    // Check if student already has pending request
    const existing = await prisma.deviceRequest.findFirst({
      where: {
        studentId: req.user.id,
        status:    'pending',
      }
    });
    if (existing)
      return res.status(409).json({ error: 'You already have a pending request' });

    // Check if student already has an issued device
    const issued = await prisma.deviceRequest.findFirst({
      where: {
        studentId: req.user.id,
        status:    'approved',
      }
    });
    if (issued)
      return res.status(409).json({ error: 'You already have a device issued' });

    const request = await prisma.deviceRequest.create({
      data: {
        studentId: req.user.id,
        deviceId,
        reason:    reason || '',
        status:    'pending',
      }
    });

    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL REQUESTS (admin) ──────────────────────────
router.get('/requests', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const requests = await prisma.deviceRequest.findMany({
      include: {
        student: {
          select: {
            id: true, name: true, avatar: true,
            avatarColor: true, grade: true, school: true,
          }
        },
        device: {
          select: {
            id: true, name: true, code: true,
            condition: true, status: true,
          }
        }
      },
      orderBy: { requestedAt: 'desc' }
    });

    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: APPROVE / REJECT REQUEST ──────────────────
router.patch('/requests/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const { status } = req.body;

    const request = await prisma.deviceRequest.findUnique({
      where:   { id: req.params.id },
      include: { device: true }
    });
    if (!request)
      return res.status(404).json({ error: 'Request not found' });

    // Update request status
    const updated = await prisma.deviceRequest.update({
      where: { id: req.params.id },
      data:  { status }
    });

    // If approved → mark device as issued
    if (status === 'approved' && request.device) {
      await prisma.device.update({
        where: { id: request.device.id },
        data:  { status: 'issued' }
      });
    }

    // If returned → mark device as available
    if (status === 'returned' && request.device) {
      await prisma.device.update({
        where: { id: request.device.id },
        data:  { status: 'available' }
      });
      await prisma.deviceRequest.update({
        where: { id: req.params.id },
        data:  { returnedAt: new Date() }
      });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: ADD DEVICE ─────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const { name, code, description, condition } = req.body;
    if (!name || !code)
      return res.status(400).json({ error: 'Name and code required' });

    const device = await prisma.device.create({
      data: {
        name,
        code,
        description: description || '',
        condition:   condition   || 'good',
        status:      'available',
      }
    });
    res.status(201).json(device);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: UPDATE DEVICE ──────────────────────────────
router.patch('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const device = await prisma.device.update({
      where: { id: req.params.id },
      data:  req.body,
    });
    res.json(device);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: DELETE DEVICE ──────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    await prisma.device.delete({
      where: { id: req.params.id }
    });
    res.json({ message: 'Device deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;