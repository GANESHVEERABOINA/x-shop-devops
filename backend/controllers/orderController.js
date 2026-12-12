import crypto from 'node:crypto';
import Stripe from 'stripe';
import Razorpay from 'razorpay';
import { buildStripeMerchandise } from '../utils/stripeAmounts.js';
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import productModel from '../models/productModel.js';
import couponModel from '../models/couponModel.js';
import {
  cleanString,
  constantTimeEquals,
  isValidObjectId,
  resolveSafeRedirectOrigin,
  sanitizeAddress,
} from '../utils/security.js';

const CURRENCY = 'inr';
const DELIVERY_CHARGE = 10;
const ALLOWED_STATUSES = [
  'Order Placed',
  'Packing',
  'Shipped',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

const getStripeClient = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || typeof key !== 'string' || !key.trim()) {
    throw new Error('STRIPE_UNCONFIGURED');
  }
  return new Stripe(key);
};

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !keyId.trim() || !keySecret.trim()) {
    throw new Error('RAZORPAY_UNCONFIGURED');
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

/**
 * Recompute authoritative line items and subtotal exclusively from persisted MongoDB products.
 * Never trusts client-provided prices, names, or totals.
 */
export const buildVerifiedOrderItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 100) {
    return { error: 'Cart is empty or exceeds item line limit', status: 400 };
  }

  const normalizedRequests = [];
  const productIds = new Set();

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') {
      return { error: 'Invalid cart item payload', status: 400 };
    }
    const id = cleanString(String(raw._id || raw.productId || ''));
    const size = cleanString(raw.size);
    const quantity = Number(raw.quantity ?? 1);

    if (!isValidObjectId(id) || !size) {
      return { error: 'Invalid product identifier or size in order', status: 400 };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return { error: 'Item quantity must be an integer between 1 and 99', status: 400 };
    }

    productIds.add(id);
    normalizedRequests.push({ id, size, quantity });
  }

  const dbProducts = await productModel.find({ _id: { $in: Array.from(productIds) } });
  const byId = new Map(dbProducts.map((p) => [String(p._id), p]));

  const verifiedItems = [];
  let subtotal = 0;

  for (const reqItem of normalizedRequests) {
    const product = byId.get(reqItem.id);
    if (!product) {
      return { error: 'One or more products in your bag no longer exist', status: 404 };
    }
    if (product.soldOut) {
      return { error: `${product.name} is currently sold out`, status: 400 };
    }
    if (Array.isArray(product.sizes) && product.sizes.length > 0 && !product.sizes.includes(reqItem.size)) {
      return { error: `Selected size ${reqItem.size} is unavailable for ${product.name}`, status: 400 };
    }

    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { error: 'Invalid product pricing configuration', status: 500 };
    }

    subtotal += unitPrice * reqItem.quantity;
    verifiedItems.push({
      _id: String(product._id),
      name: product.name,
      price: unitPrice,
      image: Array.isArray(product.image) ? product.image : [],
      category: product.category,
      subCategory: product.subCategory,
      size: reqItem.size,
      quantity: reqItem.quantity,
    });
  }

  return { verifiedItems, subtotal };
};

/**
 * Atomically check eligibility and increment coupon usage count to prevent concurrency over-redemption.
 */
const reserveServerCoupon = async (rawCouponCode, subtotal) => {
  const cleanCode = cleanString(rawCouponCode).toUpperCase();
  if (!cleanCode) {
    return { discountAmount: 0, couponCode: '' };
  }

  const updatedCoupon = await couponModel.findOneAndUpdate(
    {
      code: cleanCode,
      active: true,
      minOrderAmount: { $lte: subtotal },
      $expr: { $lt: ['$used', '$limit'] },
    },
    { $inc: { used: 1 } },
    { new: true }
  );

  if (!updatedCoupon) {
    return { error: 'Coupon code is invalid, inactive, expired, or does not meet minimum order total' };
  }

  const discountAmount =
    updatedCoupon.discountType === 'percent'
      ? Math.round((subtotal * updatedCoupon.discountValue) / 100)
      : Math.min(subtotal, updatedCoupon.discountValue);

  return { discountAmount, couponCode: updatedCoupon.code };
};

const releaseReservedCoupon = async (couponCode) => {
  if (!couponCode) return;
  await couponModel
    .findOneAndUpdate(
      { code: couponCode, used: { $gt: 0 } },
      { $inc: { used: -1 } }
    )
    .catch(() => {});
};

// Place Cash-on-Delivery order (online payments must use dedicated verified endpoints)
const placeOrder = async (req, res) => {
  let reservedCode = '';
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const requestedMethod = cleanString(req.body?.paymentMethod || 'COD').toUpperCase();
    if (requestedMethod !== 'COD') {
      return res.status(400).json({
        success: false,
        message: 'Online payment methods require gateway verification checkout',
      });
    }

    const address = sanitizeAddress(req.body?.address);
    if (!address) {
      return res.status(400).json({ success: false, message: 'Valid delivery address is required' });
    }

    const itemsResult = await buildVerifiedOrderItems(req.body?.items);
    if (itemsResult.error) {
      return res.status(itemsResult.status).json({ success: false, message: itemsResult.error });
    }

    const couponResult = await reserveServerCoupon(req.body?.couponCode, itemsResult.subtotal);
    if (couponResult.error) {
      return res.status(400).json({ success: false, message: couponResult.error });
    }
    reservedCode = couponResult.couponCode;

    const discountAmount = couponResult.discountAmount;
    const finalAmount = Math.max(0, itemsResult.subtotal - discountAmount) + DELIVERY_CHARGE;

    const newOrder = new orderModel({
      userId: String(userId),
      items: itemsResult.verifiedItems,
      address,
      amount: finalAmount,
      deliveryFee: DELIVERY_CHARGE,
      discountAmount,
      couponCode: reservedCode,
      paymentMethod: 'COD',
      payment: false,
      date: Date.now(),
      status: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          date: Date.now(),
          note: reservedCode
            ? `Order confirmed with coupon ${reservedCode} (-₹${discountAmount}).`
            : 'Order confirmed and received by X-Shop warehouse.',
        },
      ],
    });

    await newOrder.save();
    // The reservation now belongs to a committed order. Cart cleanup cannot undo it.
    reservedCode = '';
    try {
      const user = await userModel.findById(userId);
      if (user) {
        user.cartData = {};
        if (!Array.isArray(user.addresses) || user.addresses.length === 0 || req.body?.saveNewAddress === true) {
          const addresses = Array.isArray(user.addresses) ? user.addresses : [];
          const alreadySaved = addresses.some((entry) =>
            entry.street === address.street && entry.zipcode === address.zipcode &&
            entry.city === address.city && entry.phone === address.phone
          );
          if (!alreadySaved && addresses.length < 20) {
            user.addresses = [...addresses, { ...address, id: `addr_${crypto.randomUUID()}` }];
          }
        }
        await user.save();
      }
    } catch {
      // A committed order remains valid even if the cart/address cleanup fails.
    }

    return res.status(201).json({ success: true, message: 'Order Placed', orderId: newOrder._id });
  } catch {
    await releaseReservedCoupon(reservedCode);
    return res.status(500).json({ success: false, message: 'Unable to place order right now' });
  }
};

// Place order via Stripe Checkout Session
const placeOrderStripe = async (req, res) => {
  let reservedCode = '';
  let createdOrderId = null;
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const stripe = getStripeClient();
    const address = sanitizeAddress(req.body?.address);
    if (!address) {
      return res.status(400).json({ success: false, message: 'Valid delivery address is required' });
    }

    const itemsResult = await buildVerifiedOrderItems(req.body?.items);
    if (itemsResult.error) {
      return res.status(itemsResult.status).json({ success: false, message: itemsResult.error });
    }

    const couponResult = await reserveServerCoupon(req.body?.couponCode, itemsResult.subtotal);
    if (couponResult.error) {
      return res.status(400).json({ success: false, message: couponResult.error });
    }
    reservedCode = couponResult.couponCode;

    const discountAmount = couponResult.discountAmount;
    const discountedSubtotal = Math.max(0, itemsResult.subtotal - discountAmount);
    const discountedMinor = Math.round(discountedSubtotal * 100);
    const finalAmount = (discountedMinor + DELIVERY_CHARGE * 100) / 100;

    const newOrder = new orderModel({
      userId: String(userId),
      items: itemsResult.verifiedItems,
      address,
      amount: finalAmount,
      deliveryFee: DELIVERY_CHARGE,
      discountAmount,
      couponCode: reservedCode,
      paymentMethod: 'Stripe',
      payment: false,
      date: Date.now(),
      status: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          date: Date.now(),
          note: reservedCode
            ? `Order initiated via Stripe with coupon ${reservedCode} (-₹${discountAmount}).`
            : 'Order initiated via Stripe.',
        },
      ],
    });

    await newOrder.save();
    createdOrderId = newOrder._id;

    const line_items = buildStripeMerchandise(itemsResult.verifiedItems, itemsResult.subtotal, discountedMinor, CURRENCY);

    line_items.push({
      price_data: {
        currency: CURRENCY,
        product_data: { name: 'Delivery Charges' },
        unit_amount: DELIVERY_CHARGE * 100,
      },
      quantity: 1,
    });

    const redirectOrigin = resolveSafeRedirectOrigin(req);
    const session = await stripe.checkout.sessions.create({
      success_url: `${redirectOrigin}/verify?success=true&orderId=${newOrder._id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${redirectOrigin}/verify?success=false&orderId=${newOrder._id}`,
      line_items,
      mode: 'payment',
      metadata: {
        orderId: String(newOrder._id),
        userId: String(userId),
      },
    });

    newOrder.stripeSessionId = session.id;
    await newOrder.save();

    return res.json({ success: true, session_url: session.url });
  } catch (err) {
    if (createdOrderId) {
      await orderModel.findByIdAndDelete(createdOrderId).catch(() => {});
    }
    await releaseReservedCoupon(reservedCode);
    const isConfigMissing = err?.message === 'STRIPE_UNCONFIGURED';
    return res.status(isConfigMissing ? 503 : 500).json({
      success: false,
      message: isConfigMissing
        ? 'Stripe checkout is currently unavailable'
        : 'Unable to initiate Stripe payment right now',
    });
  }
};

// Verify Stripe Checkout completion server-side via Stripe API & strict ownership checks
const verifyStripe = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const orderId = cleanString(req.body?.orderId);
    const success = req.body?.success;
    const sessionId = cleanString(req.body?.sessionId);

    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Valid order ID is required' });
    }

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (String(order.userId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Forbidden: order ownership mismatch' });
    }
    if (order.paymentMethod !== 'Stripe') {
      return res.status(400).json({ success: false, message: 'Order does not use Stripe payment' });
    }

    if (success !== 'true') {
      if (!order.payment) {
        await releaseReservedCoupon(order.couponCode);
        await orderModel.findOneAndDelete({ _id: orderId, userId: String(userId), payment: false });
      }
      return res.json({ success: false, message: 'Payment was not completed' });
    }

    if (order.payment) {
      return res.json({ success: true });
    }

    const targetSessionId = order.stripeSessionId || sessionId;
    if (!targetSessionId) {
      return res.status(400).json({ success: false, message: 'Missing Stripe verification session' });
    }
    if (order.stripeSessionId && sessionId && order.stripeSessionId !== sessionId) {
      return res.status(403).json({ success: false, message: 'Stripe session mismatch' });
    }

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.retrieve(targetSessionId);
    const expectedAmount = Math.round(Number(order.amount) * 100);

    if (
      session.payment_status !== 'paid' ||
      (session.metadata?.orderId && session.metadata.orderId !== String(order._id)) ||
      Number(session.amount_total) !== expectedAmount
    ) {
      return res.status(400).json({ success: false, message: 'Stripe payment has not been completed' });
    }

    order.payment = true;
    await order.save();
    await userModel.findByIdAndUpdate(userId, { cartData: {} });
    return res.json({ success: true });
  } catch (err) {
    const isConfigMissing = err?.message === 'STRIPE_UNCONFIGURED';
    return res.status(isConfigMissing ? 503 : 500).json({
      success: false,
      message: 'Unable to verify payment right now',
    });
  }
};

// Place order via Razorpay Order API
const placeOrderRazorpay = async (req, res) => {
  let reservedCode = '';
  let createdOrderId = null;
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const razorpay = getRazorpayClient();
    const address = sanitizeAddress(req.body?.address);
    if (!address) {
      return res.status(400).json({ success: false, message: 'Valid delivery address is required' });
    }

    const itemsResult = await buildVerifiedOrderItems(req.body?.items);
    if (itemsResult.error) {
      return res.status(itemsResult.status).json({ success: false, message: itemsResult.error });
    }

    const couponResult = await reserveServerCoupon(req.body?.couponCode, itemsResult.subtotal);
    if (couponResult.error) {
      return res.status(400).json({ success: false, message: couponResult.error });
    }
    reservedCode = couponResult.couponCode;

    const discountAmount = couponResult.discountAmount;
    const finalAmount = Math.max(0, itemsResult.subtotal - discountAmount) + DELIVERY_CHARGE;

    const newOrder = new orderModel({
      userId: String(userId),
      items: itemsResult.verifiedItems,
      address,
      amount: finalAmount,
      deliveryFee: DELIVERY_CHARGE,
      discountAmount,
      couponCode: reservedCode,
      paymentMethod: 'Razorpay',
      payment: false,
      date: Date.now(),
      status: 'Order Placed',
      statusHistory: [
        { status: 'Order Placed', date: Date.now(), note: 'Order initiated via Razorpay.' },
      ],
    });

    await newOrder.save();
    createdOrderId = newOrder._id;

    const rzOrder = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100),
      currency: CURRENCY.toUpperCase(),
      receipt: String(newOrder._id),
    });

    newOrder.razorpayOrderId = rzOrder.id;
    await newOrder.save();

    return res.json({ success: true, order: rzOrder });
  } catch (err) {
    if (createdOrderId) {
      await orderModel.findByIdAndDelete(createdOrderId).catch(() => {});
    }
    await releaseReservedCoupon(reservedCode);
    const isConfigMissing = err?.message === 'RAZORPAY_UNCONFIGURED';
    return res.status(isConfigMissing ? 503 : 500).json({
      success: false,
      message: isConfigMissing
        ? 'Razorpay checkout is currently unavailable'
        : 'Unable to initiate Razorpay payment right now',
    });
  }
};

// Verify Razorpay HMAC-SHA256 signature & ownership before marking order paid
const verifyRazorpay = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const razorpayOrderId = cleanString(req.body?.razorpay_order_id);
    const razorpayPaymentId = cleanString(req.body?.razorpay_payment_id);
    const razorpaySignature = cleanString(req.body?.razorpay_signature);

    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ success: false, message: 'Incomplete Razorpay payment verification payload' });
    }

    const razorpay = getRazorpayClient();
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (!constantTimeEquals(expectedSignature, razorpaySignature)) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    const orderInfo = await razorpay.orders.fetch(razorpayOrderId);
    const order = await orderModel.findOne({
      $or: [
        ...(isValidObjectId(orderInfo.receipt) ? [{ _id: orderInfo.receipt }] : []),
        { razorpayOrderId },
      ],
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (String(order.userId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Forbidden: order ownership mismatch' });
    }
    if (order.paymentMethod !== 'Razorpay' || (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) ||
        (orderInfo.receipt && String(orderInfo.receipt) !== String(order._id))) {
      return res.status(400).json({ success: false, message: 'Order does not match this Razorpay payment' });
    }
    if (orderInfo.status !== 'paid' || cleanString(orderInfo.currency).toLowerCase() !== CURRENCY ||
        Number(orderInfo.amount_paid) !== Math.round(Number(order.amount) * 100)) {
      return res.status(400).json({ success: false, message: 'Payment Failed' });
    }

    order.payment = true;
    await order.save();
    await userModel.findByIdAndUpdate(userId, { cartData: {} });
    return res.json({ success: true, message: 'Payment Successful' });
  } catch (err) {
    const isConfigMissing = err?.message === 'RAZORPAY_UNCONFIGURED';
    return res.status(isConfigMissing ? 503 : 500).json({
      success: false,
      message: 'Unable to verify payment right now',
    });
  }
};

const allOrders = async (_req, res) => {
  try {
    const orders = await orderModel.find({ 'items.0': { $exists: true } }).sort({ date: -1 });
    return res.json({ success: true, orders });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load orders right now' });
  }
};

const userOrders = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    const orders = await orderModel
      .find({ userId: String(userId), 'items.0': { $exists: true } })
      .sort({ date: -1 });
    return res.json({ success: true, orders });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load your orders right now' });
  }
};

const updateStatus = async (req, res) => {
  try {
    const orderId = cleanString(req.body?.orderId);
    const status = cleanString(req.body?.status);

    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Valid order ID is required' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status value' });
    }

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.paymentMethod === 'Demo') {
      return res.status(409).json({ success: false, message: 'Demo orders cannot enter fulfillment' });
    }
    if (order.status === status) return res.json({ success: true, message: 'Status Updated' });
    order.status = status;
    const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
    history.push({
      status,
      date: Date.now(),
      note: `Order status updated to ${status}`,
    });
    order.statusHistory = history;

    await order.save();
    return res.json({ success: true, message: 'Status Updated' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update order status right now' });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const orderId = cleanString(req.body?.orderId);

    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: 'Valid order ID is required' });
    }

    const order = await orderModel.findOne({ _id: orderId, userId: String(userId) });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.status === 'Delivered') {
      return res.status(400).json({ success: false, message: 'Delivered orders cannot be cancelled' });
    }

    if (order.status === 'Cancelled') return res.json({ success: true, message: 'Order Cancelled Successfully' });
    order.status = 'Cancelled';
    const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
    history.push({
      status: 'Cancelled',
      date: Date.now(),
      note: 'Order was cancelled as per your request.',
    });
    order.statusHistory = history;

    await order.save();
    return res.json({ success: true, message: 'Order Cancelled Successfully' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to cancel order right now' });
  }
};

export {
  verifyRazorpay,
  verifyStripe,
  placeOrder,
  placeOrderStripe,
  placeOrderRazorpay,
  allOrders,
  userOrders,
  updateStatus,
  cancelOrder,
};
