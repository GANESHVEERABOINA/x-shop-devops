import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import validator from 'validator';
import adminModel from '../models/adminModel.js';
import expenseModel from '../models/expenseModel.js';
import { cleanString, isValidObjectId } from '../utils/security.js';

const ALLOWED_ROLES = ['Manager', 'Inventory Manager', 'Order Manager', 'Viewer'];

const getAdminProfile = async (req, res) => {
  try {
    return res.json({ success: true, admin: req.admin });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to fetch administrator profile' });
  }
};

const getSystemHealth = async (req, res) => {
  try {
    const dbStates = ['Disconnected', 'Connected', 'Connecting', 'Disconnecting'];
    const readyState = mongoose.connection.readyState;
    const dbConnected = readyState === 1;

    let dbPingMs = null;
    if (dbConnected && mongoose.connection.db) {
      const start = Date.now();
      await mongoose.connection.db.admin().ping();
      dbPingMs = Date.now() - start;
    }

    return res.json({
      success: true,
      backend: { online: true },
      database: {
        online: dbConnected,
        state: dbStates[readyState] || 'Unknown',
        pingMs: dbPingMs,
      },
      adminAuth: {
        valid: true,
        role: req.admin?.role || 'Admin',
      },
      timestamp: Date.now(),
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to check system health right now' });
  }
};

const listExpenses = async (_req, res) => {
  try {
    const expenses = await expenseModel.find({}).sort({ date: -1 });
    return res.json({ success: true, expenses });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load expenses right now' });
  }
};

const addExpense = async (req, res) => {
  try {
    const category = cleanString(req.body?.category);
    const note = cleanString(req.body?.note);
    const numAmount = Number(req.body?.amount);

    if (!category || !Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid category and positive amount are required' });
    }

    const newExpense = new expenseModel({
      category,
      amount: numAmount,
      note: note || category,
      addedBy: req.admin?.email || 'Admin',
      date: Date.now(),
    });

    await newExpense.save();
    return res.status(201).json({
      success: true,
      message: 'Expense saved to database',
      expense: newExpense,
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to save expense right now' });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid expense ID is required' });
    }
    const deleted = await expenseModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Expense record not found' });
    }
    return res.json({ success: true, message: 'Expense removed' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to remove expense right now' });
  }
};

const listAdmins = async (req, res) => {
  try {
    const secondaryAdmins = await adminModel
      .find({})
      .select('-password')
      .sort({ createdAt: -1 });

    const primaryAdmin = {
      _id: 'primary-admin',
      name: 'Primary Admin',
      email: process.env.ADMIN_EMAIL,
      role: 'Primary Admin',
      isPrimary: true,
      addedBy: 'System',
      createdAt: null,
    };

    const team = [
      primaryAdmin,
      ...secondaryAdmins.map((a) => ({
        _id: a._id,
        name: a.name,
        email: a.email,
        role: a.role,
        isPrimary: false,
        addedBy: a.addedBy,
        createdAt: a.createdAt,
      })),
    ];

    return res.json({ success: true, admins: team, currentAdmin: req.admin });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to load administrators right now' });
  }
};

const addAdmin = async (req, res) => {
  try {
    if (!req.admin?.isPrimary) {
      return res.status(403).json({ success: false, message: 'Only Primary Admin can add new admins' });
    }

    const name = cleanString(req.body?.name);
    const cleanEmail = cleanString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = cleanString(req.body?.role);

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }
    if (!validator.isEmail(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }
    if (cleanEmail === cleanString(process.env.ADMIN_EMAIL).toLowerCase()) {
      return res.status(400).json({ success: false, message: 'This email belongs to the Primary Admin' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const existing = await adminModel.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An admin with this email already exists' });
    }

    const validRole = ALLOWED_ROLES.includes(role) ? role : 'Manager';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newAdmin = new adminModel({
      name,
      email: cleanEmail,
      password: hashedPassword,
      role: validRole,
      addedBy: req.admin.email,
      createdAt: Date.now(),
    });

    await newAdmin.save();
    return res.status(201).json({ success: true, message: `${name} added as ${validRole}` });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to add administrator right now' });
  }
};

const updateAdminRole = async (req, res) => {
  try {
    if (!req.admin?.isPrimary) {
      return res.status(403).json({ success: false, message: 'Only Primary Admin can change roles' });
    }

    const id = cleanString(req.body?.id);
    const role = cleanString(req.body?.role);

    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid administrator ID is required' });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    const updated = await adminModel.findByIdAndUpdate(id, { role }, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Admin account not found' });
    }

    return res.json({ success: true, message: `Role updated to ${role}` });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to update role right now' });
  }
};

const removeAdmin = async (req, res) => {
  try {
    if (!req.admin?.isPrimary) {
      return res.status(403).json({ success: false, message: 'Only Primary Admin can remove admins' });
    }

    const id = cleanString(req.body?.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Valid administrator ID is required' });
    }

    const deleted = await adminModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Admin account not found' });
    }
    return res.json({ success: true, message: 'Admin access revoked' });
  } catch {
    return res.status(500).json({ success: false, message: 'Unable to remove administrator right now' });
  }
};

export {
  getAdminProfile,
  getSystemHealth,
  listExpenses,
  addExpense,
  deleteExpense,
  listAdmins,
  addAdmin,
  updateAdminRole,
  removeAdmin,
};
