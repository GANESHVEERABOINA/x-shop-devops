import { createHash } from 'node:crypto';
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import couponModel from '../models/couponModel.js';
import { buildVerifiedOrderItems } from './orderController.js';
import { cleanString, isValidObjectId, sanitizeAddress } from '../utils/security.js';

const digest = (value) => createHash('sha256').update(value).digest('hex');
const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
const deliveryFee = 10;

const demoEnabled = () => {
  if (process.env.NODE_ENV !== 'development' || process.env.XSHOP_DEMO_PAYMENT !== '1') return false;
  try {
    const db = new URL(process.env.MONGODB_URI || '');
    return db.protocol === 'mongodb:' && loopback.has(db.hostname) &&
      !db.searchParams.has('replicaSet') && db.searchParams.get('directConnection') !== 'false';
  } catch { return false; }
};

export const paymentOptions = (_req, res) => res.set('Cache-Control', 'no-store').json({ success: true, demoEnabled: demoEnabled() });
export const requireDemoPayment = (_req, res, next) => demoEnabled()
  ? next()
  : res.status(404).json({ success: false, message: 'Demo payment is unavailable' });

export const placeDemoOrder = async (req, res) => {
  const userId = String(req.userId || '');
  if (!isValidObjectId(userId)) return res.status(401).json({ success: false, message: 'Sign in to place an order' });
  const key = req.get('Idempotency-Key') || '';
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(key)) {
    return res.status(400).json({ success: false, message: 'A valid checkout request key is required' });
  }
  const address = sanitizeAddress(req.body?.address);
  const items = req.body?.items;
  if (!address || !Array.isArray(items) || !items.length || items.length > 100) {
    return res.status(400).json({ success: false, message: 'A cart and valid delivery address are required' });
  }
  const couponCode = cleanString(req.body?.couponCode).toUpperCase();
  const requestItems = items.map((item) => JSON.stringify([
    item?._id || item?.productId || '', cleanString(item?.size), item?.quantity ?? 1,
  ])).sort();
  const checkoutFingerprint = digest(JSON.stringify([address, requestItems, couponCode]));
  // Mongo enforces _id uniqueness even if application-managed indexes are disabled.
  const orderId = digest(JSON.stringify(['xshop-local-demo-v1', userId, key])).slice(0, 24);
  const lookup = () => orderModel.findById(orderId).select('+checkoutFingerprint');
  const complete = (status) => res.status(status).json({
    success: true, message: 'Demo order placed. No money was charged.', orderId, demo: true,
    paymentSimulation: 'succeeded',
  });
  const reuse = (order) => {
    if (order?.paymentMethod === 'Demo' && order.userId === userId &&
        order.checkoutFingerprint === checkoutFingerprint) return complete(200);
    return res.status(409).json({ success: false, message: 'That checkout request key is already in use' });
  };
  try {
    if (!await userModel.exists({ _id: userId })) {
      return res.status(401).json({ success: false, message: 'Sign in to place an order' });
    }
    const existing = await lookup();
    if (existing) return reuse(existing);
    const verified = await buildVerifiedOrderItems(items);
    if (verified.error) return res.status(verified.status).json({ success: false, message: verified.error });
    let discountAmount = 0;
    if (couponCode) {
      // A simulation never consumes promo capacity.
      const coupon = await couponModel.findOne({ code: couponCode, active: true, minOrderAmount: { $lte: verified.subtotal }, $expr: { $lt: ['$used', '$limit'] } });
      if (!coupon) return res.status(400).json({ success: false, message: 'Coupon is not available for this order' });
      discountAmount = coupon.discountType === 'percent'
        ? Math.round(verified.subtotal * coupon.discountValue / 100)
        : Math.min(verified.subtotal, coupon.discountValue);
    }
    const now = Date.now();
    try {
      await orderModel.create({
        _id: orderId, userId, items: verified.verifiedItems, address, checkoutFingerprint,
        amount: Math.max(0, verified.subtotal - discountAmount) + deliveryFee,
        discountAmount, deliveryFee, couponCode, date: now, payment: false,
        paymentMethod: 'Demo', paymentSimulation: 'succeeded', status: 'Order Placed',
        statusHistory: [{ status: 'Order Placed', date: now, note: 'Demo checkout completed. No money was charged.' }],
      });
    } catch (error) {
      if (error?.code === 11000) return reuse(await lookup());
      throw error;
    }
    // Once durable, a failed cart cleanup must not report checkout as failed.
    await userModel.findByIdAndUpdate(userId, { cartData: {} }).catch(() => {});
    return complete(201);
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to place the demo order right now' });
  }
};
