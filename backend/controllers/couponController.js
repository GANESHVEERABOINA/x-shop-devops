import couponModel from '../models/couponModel.js';
import { cleanString, isValidObjectId } from '../utils/security.js';

const listCoupons = async (_req, res) => {
  try {
    const coupons = await couponModel.find({}).sort({ createdAt: -1 });
    return res.json({ success: true, coupons });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load coupons right now' });
  }
};

const createCoupon = async (req, res) => {
  try {
    const cleanCode = cleanString(req.body?.code).toUpperCase().replace(/\s+/g, '');
    const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
    const val = Number(req.body?.discountValue);
    const minAmount = req.body?.minOrderAmount !== undefined ? Number(req.body.minOrderAmount) : 0;
    const usageLimit = req.body?.limit !== undefined ? Number(req.body.limit) : 100;

    if (!cleanCode || cleanCode.length > 32) {
      return res.status(400).json({ success: false, message: 'Valid coupon code is required' });
    }
    if (!Number.isFinite(val) || val <= 0) {
      return res.status(400).json({ success: false, message: 'Enter a valid discount value' });
    }
    if (discountType === 'percent' && val > 90) {
      return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 90%' });
    }
    if (!Number.isFinite(minAmount) || minAmount < 0) {
      return res.status(400).json({ success: false, message: 'Minimum order amount cannot be negative' });
    }
    if (!Number.isInteger(usageLimit) || usageLimit < 1) {
      return res.status(400).json({ success: false, message: 'Usage limit must be at least 1' });
    }

    const exists = await couponModel.findOne({ code: cleanCode });
    if (exists) {
      return res.status(409).json({ success: false, message: 'This coupon code already exists' });
    }

    const descText =
      cleanString(req.body?.desc) ||
      (discountType === 'flat' ? `Flat ₹${val} off` : `${val}% off your order`);

    const newCoupon = new couponModel({
      code: cleanCode,
      discountType,
      discountValue: val,
      minOrderAmount: minAmount,
      desc: descText,
      active: true,
      used: 0,
      limit: usageLimit,
      createdAt: Date.now(),
    });

    await newCoupon.save();
    return res.status(201).json({ success: true, message: `Coupon ${cleanCode} created`, coupon: newCoupon });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to create coupon right now' });
  }
};

const toggleCoupon = async (req, res) => {
  try {
    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid coupon ID is required' });
    }
    const coupon = await couponModel.findById(id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    coupon.active = !coupon.active;
    await coupon.save();
    return res.json({
      success: true,
      message: coupon.active ? 'Coupon activated' : 'Coupon paused',
      coupon,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update coupon right now' });
  }
};

const deleteCoupon = async (req, res) => {
  try {
    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid coupon ID is required' });
    }
    const deleted = await couponModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }
    return res.json({ success: true, message: 'Coupon deleted' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to delete coupon right now' });
  }
};

const validateCoupon = async (req, res) => {
  try {
    const cleanCode = cleanString(req.body?.code).toUpperCase();
    const orderSubtotal = Number(req.body?.subtotal ?? 0);

    if (!cleanCode) {
      return res.status(400).json({ success: false, message: 'Please enter a coupon code' });
    }
    if (!Number.isFinite(orderSubtotal) || orderSubtotal < 0) {
      return res.status(400).json({ success: false, message: 'Invalid order subtotal' });
    }

    const coupon = await couponModel.findOne({ code: cleanCode });
    if (!coupon || !coupon.active) {
      return res.status(400).json({ success: false, message: 'Invalid or inactive coupon code' });
    }

    if (coupon.used >= coupon.limit) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit reached' });
    }

    if (orderSubtotal < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order of ₹${coupon.minOrderAmount} required for this coupon`,
      });
    }

    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.round((orderSubtotal * coupon.discountValue) / 100)
        : Math.min(orderSubtotal, coupon.discountValue);

    return res.json({
      success: true,
      message: `Coupon ${coupon.code} applied! You saved ₹${discountAmount}`,
      discountAmount,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        desc: coupon.desc,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to validate coupon right now' });
  }
};

export { listCoupons, createCoupon, toggleCoupon, deleteCoupon, validateCoupon };
