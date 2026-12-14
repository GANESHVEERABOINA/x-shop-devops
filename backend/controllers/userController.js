import bcrypt from 'bcrypt';
import validator from 'validator';
import userModel from '../models/userModel.js';
import adminModel from '../models/adminModel.js';
import {
  cleanString,
  constantTimeEquals,
  isPlainString,
  isSafeKey,
  isValidObjectId,
  sanitizeAddress,
  signAuthToken,
} from '../utils/security.js';

const INVALID_CREDENTIAL_MSG = 'Invalid email or password';

const loginUser = async (req, res) => {
  try {
    const cleanEmail = cleanString(req.body?.email).toLowerCase();
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!validator.isEmail(cleanEmail) || !rawPassword) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const user = await userModel.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const isMatch = await bcrypt.compare(rawPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const token = signAuthToken({ id: String(user._id) }, '7d');
    return res.json({ success: true, token });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to process sign-in request' });
  }
};

const registerUser = async (req, res) => {
  try {
    const cleanName = cleanString(req.body?.name);
    const cleanEmail = cleanString(req.body?.email).toLowerCase();
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({ success: false, message: 'Please enter a valid full name' });
    }
    if (!validator.isEmail(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email' });
    }
    if (rawPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const exists = await userModel.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(rawPassword, salt);

    const newUser = new userModel({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
    });

    const user = await newUser.save();
    const token = signAuthToken({ id: String(user._id) }, '7d');

    return res.status(201).json({ success: true, token });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to complete registration right now' });
  }
};

const adminLogin = async (req, res) => {
  try {
    const cleanEmail = cleanString(req.body?.email).toLowerCase();
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const cleanPassword = rawPassword.trim();

    if (!validator.isEmail(cleanEmail) || !rawPassword) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const envEmail = cleanString(process.env.ADMIN_EMAIL).toLowerCase();
    const envPassword = typeof process.env.ADMIN_PASSWORD === 'string' ? process.env.ADMIN_PASSWORD : '';

    if (
      envEmail &&
      envPassword &&
      cleanEmail === envEmail &&
      (constantTimeEquals(rawPassword, envPassword) ||
        constantTimeEquals(cleanPassword, envPassword.trim()))
    ) {
      const adminInfo = {
        name: 'Primary Admin',
        email: process.env.ADMIN_EMAIL,
        role: 'Primary Admin',
        isPrimary: true,
      };
      const token = signAuthToken(adminInfo, '12h');
      return res.json({ success: true, token, admin: adminInfo });
    }

    const secondaryAdmin = await adminModel.findOne({ email: cleanEmail });
    if (!secondaryAdmin) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const isMatch =
      (await bcrypt.compare(rawPassword, secondaryAdmin.password)) ||
      (cleanPassword !== rawPassword && (await bcrypt.compare(cleanPassword, secondaryAdmin.password)));

    if (!isMatch) {
      return res.status(401).json({ success: false, message: INVALID_CREDENTIAL_MSG });
    }

    const adminInfo = {
      id: String(secondaryAdmin._id),
      name: secondaryAdmin.name,
      email: secondaryAdmin.email,
      role: secondaryAdmin.role,
      isPrimary: false,
    };
    const token = signAuthToken(adminInfo, '12h');
    return res.json({ success: true, token, admin: adminInfo });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to process admin sign-in' });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    const userData = await userModel.findById(userId).select('-password');
    if (!userData) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    return res.json({ success: true, userData });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to fetch user profile' });
  }
};

const updateUserAddress = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const cleanAddr = sanitizeAddress(req.body?.address);
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!cleanAddr) {
      return res.status(400).json({ success: false, message: 'Valid address details are required' });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    if (!Array.isArray(user.addresses)) {
      user.addresses = [];
    }

    user.addresses.push({ ...cleanAddr, id: `addr_${Date.now()}` });
    await user.save();

    return res.json({ success: true, message: 'Address saved successfully', addresses: user.addresses });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to save address right now' });
  }
};

const toggleWishlist = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    const itemId = cleanString(req.body?.itemId);
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }
    if (!isPlainString(itemId) || !isSafeKey(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid product identifier' });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    let wishlist = Array.isArray(user.wishlist) ? [...user.wishlist] : [];
    if (wishlist.includes(itemId)) {
      wishlist = wishlist.filter((id) => id !== itemId);
    } else {
      wishlist.push(itemId);
    }

    user.wishlist = wishlist;
    await user.save();

    return res.json({ success: true, message: 'Wishlist updated', wishlist: user.wishlist });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update wishlist right now' });
  }
};

const getUserWishlist = async (req, res) => {
  try {
    const userId = req.userId || req.body?.userId;
    if (!isValidObjectId(userId)) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    const user = await userModel.findById(userId).select('wishlist');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not Authorized Login Again' });
    }

    return res.json({
      success: true,
      wishlist: Array.isArray(user.wishlist) ? user.wishlist : [],
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load wishlist right now' });
  }
};

export {
  loginUser,
  registerUser,
  adminLogin,
  getUserProfile,
  updateUserAddress,
  toggleWishlist,
  getUserWishlist,
};
