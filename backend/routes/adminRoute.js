import express from 'express';
import adminAuth from '../middleware/adminAuth.js';
import requireRole from '../middleware/roleAuth.js';
import {
  getAdminProfile,
  getSystemHealth,
  listExpenses,
  addExpense,
  deleteExpense,
  listAdmins,
  addAdmin,
  updateAdminRole,
  removeAdmin,
} from '../controllers/adminController.js';

const adminRouter = express.Router();

adminRouter.get('/me', adminAuth, getAdminProfile);
adminRouter.get('/health', adminAuth, getSystemHealth);

// Financial expenses management
adminRouter.get('/expenses/list', adminAuth, listExpenses);
adminRouter.post('/expenses/add', adminAuth, requireRole('Primary Admin', 'Manager'), addExpense);
adminRouter.post('/expenses/delete', adminAuth, requireRole('Primary Admin', 'Manager'), deleteExpense);

// Team role management
adminRouter.get('/list', adminAuth, listAdmins);
adminRouter.post('/add', adminAuth, requireRole('Primary Admin'), addAdmin);
adminRouter.post('/update-role', adminAuth, requireRole('Primary Admin'), updateAdminRole);
adminRouter.post('/remove', adminAuth, requireRole('Primary Admin'), removeAdmin);

export default adminRouter;
