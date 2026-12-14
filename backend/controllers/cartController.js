import userModel from '../models/userModel.js';
import productModel from '../models/productModel.js';
import { cleanString, isSafeKey, isValidObjectId } from '../utils/security.js';

const notAuthorized = (res) => res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
const validVariantKey = (size) => isSafeKey(size) && size.length <= 64 && !size.includes('$') && !size.includes(String.fromCharCode(0));

// Fractional sizes (for example, "7.5") are literal keys in existing carts.
// For those only, compare-and-swap the snapshot rather than using a Mongo path.
const changeLiteralVariant = async (userId, itemId, size, quantity, res, message) => {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const user = await userModel.findById(userId).select('cartData').lean();
    if (!user) return notAuthorized(res);
    const previous = user.cartData || {};
    const next = structuredClone(previous);
    const bucket = next[itemId] && typeof next[itemId] === 'object' ? next[itemId] : {};
    const newQuantity = quantity === null ? Math.min(99, (Number(bucket[size]) || 0) + 1) : quantity;
    if (newQuantity === 0) delete bucket[size];
    else bucket[size] = newQuantity;
    if (Object.keys(bucket).length) next[itemId] = bucket;
    else delete next[itemId];
    const result = await userModel.updateOne(
      { _id: userId, $expr: { $eq: [{ $ifNull: ['$cartData', {}] }, { $literal: previous }] } },
      { $set: { cartData: next } }
    );
    if (result.matchedCount) return res.json({ success: true, message });
  }
  return res.status(409).json({ success: false, message: 'The bag changed. Refresh it and try again.' });
};

const checkVariant = async (itemId, size) => {
  const product = await productModel.findById(itemId);
  if (!product) return { status: 404, message: 'Product not found' };
  if (product.soldOut) return { status: 400, message: 'This item is currently sold out' };
  if (!Array.isArray(product.sizes) || !product.sizes.includes(size)) {
    return { status: 400, message: 'This size is not available for the product' };
  }
  return null;
};

const addToCart = async (req, res) => {
  try {
    const userId = req.userId;
    const itemId = cleanString(req.body?.itemId).toLowerCase();
    const size = cleanString(req.body?.size);

    if (!isValidObjectId(userId)) return notAuthorized(res);
    if (!isValidObjectId(itemId) || !validVariantKey(size)) {
      return res.status(400).json({ success: false, message: 'Valid item and size are required' });
    }

    const variantError = await checkVariant(itemId, size);
    if (variantError) return res.status(variantError.status).json({ success: false, message: variantError.message });

    if (size.includes('.')) return await changeLiteralVariant(userId, itemId, size, null, res, 'Added To Cart');

    // Mutate only one variant, so simultaneous changes to other variants cannot be lost.
    const path = `cartData.${itemId}.${size}`;
    const result = await userModel.updateOne(
      { _id: userId, $or: [{ [path]: { $exists: false } }, { [path]: { $lt: 99 } }] },
      { $inc: { [path]: 1 } }
    );
    // A matched user at the limit keeps the preexisting successful no-op behavior.
    if (!result.matchedCount && !await userModel.exists({ _id: userId })) return notAuthorized(res);
    return res.json({ success: true, message: 'Added To Cart' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update shopping bag' });
  }
};

const updateCart = async (req, res) => {
  try {
    const userId = req.userId;
    const itemId = cleanString(req.body?.itemId);
    const size = cleanString(req.body?.size);
    const raw = req.body?.quantity;
    const qty = (typeof raw === 'number' || (typeof raw === 'string' && raw.trim())) ? Number(raw) : NaN;

    if (!isValidObjectId(userId)) return notAuthorized(res);
    if (!isValidObjectId(itemId) || !validVariantKey(size) || !Number.isInteger(qty) || qty < 0 || qty > 99) {
      return res.status(400).json({ success: false, message: 'Invalid cart item update parameters' });
    }

    // Remove stale variants even if the catalog item is no longer available. Retain the
    // original ID casing for removal so legacy cart entries can be removed.
    const id = qty === 0 ? itemId : itemId.toLowerCase();
    const productPath = `cartData.${id}`;
    const path = `${productPath}.${size}`;
    if (qty > 0) {
      const variantError = await checkVariant(id, size);
      if (variantError) return res.status(variantError.status).json({ success: false, message: variantError.message });
    }

    if (size.includes('.')) return await changeLiteralVariant(userId, id, size, qty, res, 'Cart Updated');

    const result = await userModel.updateOne(
      { _id: userId },
      qty === 0 ? { $unset: { [path]: 1 } } : { $set: { [path]: qty } }
    );
    if (!result.matchedCount) return notAuthorized(res);
    // Clean an empty product bucket only while it is still empty.
    if (qty === 0) await userModel.updateOne({ _id: userId, [productPath]: {} }, { $unset: { [productPath]: 1 } });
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
