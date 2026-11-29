import userModel from '../models/userModel.js';
import productModel from '../models/productModel.js';
import { cleanString, isSafeKey, isValidObjectId } from '../utils/security.js';

const addToCart = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const itemId = cleanString(req.body?.itemId);
    const size = cleanString(req.body?.size);

    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!isValidObjectId(itemId) || !size || !isSafeKey(itemId) || !isSafeKey(size)) {
      return res.status(400).json({ success: false, message: 'Valid item and size are required' });
    }

    const product = await productModel.findById(itemId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.soldOut) {
      return res.status(400).json({ success: false, message: 'This item is currently sold out' });
    }

    const userData = await userModel.findById(userId);
    if (!userData) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const cartData =
      userData.cartData && typeof userData.cartData === 'object'
        ? structuredClone(userData.cartData)
        : {};

    if (!cartData[itemId] || typeof cartData[itemId] !== 'object') {
      cartData[itemId] = {};
    }
    const nextQty = Math.min(99, (Number(cartData[itemId][size]) || 0) + 1);
    cartData[itemId][size] = nextQty;

    await userModel.findByIdAndUpdate(userId, { cartData });
    return res.json({ success: true, message: 'Added To Cart' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update shopping bag' });
  }
};

const updateCart = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const itemId = cleanString(req.body?.itemId);
    const size = cleanString(req.body?.size);
    const qty = Number(req.body?.quantity);

    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!isSafeKey(itemId) || !isSafeKey(size) || !Number.isInteger(qty) || qty < 0 || qty > 99) {
      return res.status(400).json({ success: false, message: 'Invalid cart item update parameters' });
    }

    const userData = await userModel.findById(userId);
    if (!userData) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const cartData =
      userData.cartData && typeof userData.cartData === 'object'
        ? structuredClone(userData.cartData)
        : {};

    if (qty === 0) {
      if (cartData[itemId] && typeof cartData[itemId] === 'object') {
        delete cartData[itemId][size];
        if (Object.keys(cartData[itemId]).length === 0) {
          delete cartData[itemId];
        }
      }
    } else {
      if (!cartData[itemId] || typeof cartData[itemId] !== 'object') {
        cartData[itemId] = {};
      }
      cartData[itemId][size] = qty;
    }

    await userModel.findByIdAndUpdate(userId, { cartData });
    return res.json({ success: true, message: 'Cart Updated' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update shopping bag' });
  }
};

const getUserCart = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const userData = await userModel.findById(userId).select('cartData');
    if (!userData) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const cartData = userData.cartData && typeof userData.cartData === 'object' ? userData.cartData : {};
    return res.json({ success: true, cartData });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load shopping bag' });
  }
};

export { addToCart, updateCart, getUserCart };
