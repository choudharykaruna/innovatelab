const express  = require('express');
const Razorpay = require('razorpay');
const crypto   = require('crypto');
const jwt      = require('jsonwebtoken');
const prisma   = require('../prisma');

const router = express.Router();

// ── Lazy Razorpay init ────────────────────────────────
let razorpay;
function getRazorpay() {
  if (!razorpay) {
    razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpay;
}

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

// ── CREATE ORDER ──────────────────────────────────────
router.post('/create-order', auth, async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId)
      return res.status(400).json({ error: 'courseId is required' });

    // Find course
    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });
    if (!course)
      return res.status(404).json({ error: 'Course not found' });

    // Check already enrolled
    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: courseId,
        }
      }
    });
    if (existing)
      return res.status(409).json({ error: 'Already enrolled in this course' });

    const amount = (course.price || 999) * 100;

    console.log('Creating Razorpay order:', { amount, courseId, userId: req.user.id });

    const order = await getRazorpay().orders.create({
      amount,
      currency: 'INR',
      receipt:  `rcpt_${Date.now()}`,
      notes: {
        courseId: courseId.toString(),
        userId:   req.user.id.toString(),
      },
    });

    console.log('Order created:', order.id);

    res.json({
      orderId:    order.id,
      amount:     order.amount,
      currency:   order.currency,
      courseName: course.title,
      keyId:      process.env.RAZORPAY_KEY_ID,
    });

  } catch (err) {
    console.error('Payment error:', err);
    res.status(500).json({ error: err.message || 'Payment failed' });
  }
});

// ── VERIFY PAYMENT ────────────────────────────────────
router.post('/verify', auth, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      courseId
    } = req.body;

    // Verify signature
    const body     = razorpay_order_id + '|' + razorpay_payment_id;
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature)
      return res.status(400).json({ error: 'Payment verification failed' });

    // Find course
    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });
    if (!course)
      return res.status(404).json({ error: 'Course not found' });

    // Check already enrolled
    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: courseId,
        }
      }
    });
    if (existing)
      return res.status(409).json({ error: 'Already enrolled' });

    // Enroll student
    const enrollment = await prisma.enrollment.create({
      data: {
        userId:    req.user.id,
        courseId:  courseId,
        status:    'active',
        paidAmount: course.price || 999,
        paymentId:  razorpay_payment_id,
        orderId:    razorpay_order_id,
        progress:   0,
      }
    });

    res.json({ success: true, enrollment });

  } catch (err) {
    console.error('Verify error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── FREE ENROLL (price = 0) ───────────────────────────
router.post('/free-enroll', auth, async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId)
      return res.status(400).json({ error: 'courseId is required' });

    const course = await prisma.course.findUnique({
      where: { id: courseId }
    });
    if (!course)
      return res.status(404).json({ error: 'Course not found' });

    if (course.price > 0)
      return res.status(400).json({ error: 'This course requires payment' });

    const existing = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: courseId,
        }
      }
    });
    if (existing)
      return res.status(409).json({ error: 'Already enrolled' });

    const enrollment = await prisma.enrollment.create({
      data: {
        userId:    req.user.id,
        courseId:  courseId,
        status:    'active',
        paidAmount: 0,
        progress:   0,
      }
    });

    res.status(201).json({ success: true, enrollment });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;