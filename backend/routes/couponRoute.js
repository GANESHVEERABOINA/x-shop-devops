import express from 'express';
import adminAuth from '../middleware/adminAuth.js';
import authUser from '../middleware/auth.js';
import requireRole from '../middleware/roleAuth.js';
import {
  listCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  validateCoupon,
} from '../controllers/couponController.js';

const couponRouter = express.Router();

// Admin management routes
couponRouter.get('/list', adminAuth, listCoupons);
couponRouter.post('/create', adminAuth, requireRole('Primary Admin', 'Manager'), createCoupon);
couponRouter.post('/toggle', adminAuth, requireRole('Primary Admin', 'Manager'), toggleCoupon);
couponRouter.post('/delete', adminAuth, requireRole('Primary Admin', 'Manager'), deleteCoupon);

// Authenticated customer checkout validation route
couponRouter.post('/validate', authUser, validateCoupon);

export default couponRouter;
