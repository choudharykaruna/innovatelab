// backend/routes/kit-payment.js
// Follows the exact same pattern as payment.js (course enrollment)

const express  = require('express');
const Razorpay = require('razorpay');
const crypto   = require('crypto');
const jwt      = require('jsonwebtoken');
const prisma   = require('../prisma');

const router = express.Router();

// ── Lazy Razorpay init (same as payment.js) ──────────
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

// ── Auth middleware (same as payment.js) ─────────────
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

// ── CREATE KIT ORDER ──────────────────────────────────
// POST /api/kit-payment/create-order
// Body: { kitId, type: 'buy' | 'rent' }
router.post('/create-order', auth, async (req, res) => {
  try {
    const { kitId, type } = req.body;
    if (!kitId || !type)
      return res.status(400).json({ error: 'kitId and type are required' });
    if (!['buy', 'rent'].includes(type))
      return res.status(400).json({ error: 'type must be buy or rent' });

    // Find kit
    const kit = await prisma.kit.findUnique({ where: { id: kitId } });
    if (!kit)
      return res.status(404).json({ error: 'Kit not found' });

    // Check already ordered
    const existing = await prisma.kitOrder.findFirst({
      where: {
        userId: req.user.id,
        kitId,
        status: { in: ['paid', 'shipped'] },
      }
    });
    if (existing)
      return res.status(409).json({ error: 'You already have this kit' });

    const price  = type === 'buy' ? kit.priceBuy : kit.priceRent;
    const amount = price * 100; // paise

    const order = await getRazorpay().orders.create({
      amount,
      currency: 'INR',
      receipt:  `kit_${Date.now()}`,
      notes: {
        kitId:  kitId.toString(),
        userId: req.user.id.toString(),
        type,
      },
    });

    res.json({
      orderId:  order.id,
      amount:   order.amount,
      currency: order.currency,
      kitName:  kit.title,
      type,
      keyId:    process.env.RAZORPAY_KEY_ID,
    });

  } catch (err) {
    console.error('Kit payment error:', err);
    res.status(500).json({ error: err.message || 'Payment failed' });
  }
});

// ── VERIFY KIT PAYMENT ────────────────────────────────
// POST /api/kit-payment/verify
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, kitId, type }
router.post('/verify', auth, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      kitId,
      type,
    } = req.body;

    // Verify signature (same as payment.js)
    const body     = razorpay_order_id + '|' + razorpay_payment_id;
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature)
      return res.status(400).json({ error: 'Payment verification failed' });

    // Find kit
    const kit = await prisma.kit.findUnique({ where: { id: kitId } });
    if (!kit)
      return res.status(404).json({ error: 'Kit not found' });

    // Check already ordered
    const existing = await prisma.kitOrder.findFirst({
      where: {
        userId: req.user.id,
        kitId,
        status: { in: ['paid', 'shipped'] },
      }
    });
    if (existing)
      return res.status(409).json({ error: 'Already ordered' });

    const price = type === 'buy' ? kit.priceBuy : kit.priceRent;

    // Set return date for rentals (8 weeks from now)
    const returnAt = type === 'rent'
      ? new Date(Date.now() + 8 * 7 * 24 * 60 * 60 * 1000)
      : null;

    // Create kit order — this unlocks the tutorial
    const order = await prisma.kitOrder.create({
      data: {
        userId:    req.user.id,
        kitId,
        type,
        status:    'paid',
        paidAmount: price,
        paymentId:  razorpay_payment_id,
        orderId:    razorpay_order_id,
        returnAt,
      }
    });

    res.json({ success: true, order });

  } catch (err) {
    console.error('Kit verify error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── CHECK IF STUDENT HAS KIT (tutorial access check) ─
// GET /api/kit-payment/access/:kitId
router.get('/access/:kitId', auth, async (req, res) => {
  try {
    const order = await prisma.kitOrder.findFirst({
      where: {
        userId: req.user.id,
        kitId:  req.params.kitId,
        status: { in: ['paid', 'shipped'] },
      }
    });
    res.json({ hasAccess: !!order, order: order || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET MY KIT ORDERS (for My Device tab) ────────────
// GET /api/kit-payment/my-orders
router.get('/my-orders', auth, async (req, res) => {
  try {
    const orders = await prisma.kitOrder.findMany({
      where: { userId: req.user.id },
      include: {
        kit: {
          select: {
            id: true, title: true, subtitle: true,
            icon: true, image: true, category: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: GET ALL KIT ORDERS ─────────────────────────
// GET /api/kit-payment/orders (admin only)
router.get('/orders', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const orders = await prisma.kitOrder.findMany({
      include: {
        kit:  { select: { id: true, title: true, icon: true } },
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ADMIN: UPDATE ORDER STATUS ────────────────────────
// PATCH /api/kit-payment/orders/:id
// Body: { status: 'shipped' | 'returned' }
router.patch('/orders/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN')
      return res.status(403).json({ error: 'Admins only' });

    const { status } = req.body;
    const data = { status };
    if (status === 'shipped') data.shippedAt = new Date();

    const order = await prisma.kitOrder.update({
      where: { id: req.params.id },
      data,
    });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;