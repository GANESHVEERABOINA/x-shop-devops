import express from 'express';
import {
  placeOrder,
  placeOrderStripe,
  placeOrderRazorpay,
  allOrders,
  userOrders,
  updateStatus,
  verifyStripe,
  verifyRazorpay,
  cancelOrder,
} from '../controllers/orderController.js';
import { paymentOptions, placeDemoOrder, requireDemoPayment } from '../controllers/demoOrderController.js';
import adminAuth from '../middleware/adminAuth.js';
import requireRole from '../middleware/roleAuth.js';
import authUser from '../middleware/auth.js';

const orderRouter = express.Router();

// Admin order operations
orderRouter.post('/list', adminAuth, allOrders);
orderRouter.post('/status', adminAuth, requireRole('Primary Admin', 'Manager', 'Order Manager'), updateStatus);

// Customer checkout & gateway initiation
orderRouter.get('/payment-options', paymentOptions);
orderRouter.post('/demo', requireDemoPayment, authUser, placeDemoOrder);
orderRouter.post('/place', authUser, placeOrder);
orderRouter.post('/stripe', authUser, placeOrderStripe);
orderRouter.post('/razorpay', authUser, placeOrderRazorpay);

// Customer order history & cancellation
orderRouter.post('/userorders', authUser, userOrders);
orderRouter.post('/cancel', authUser, cancelOrder);

// Customer payment verification
orderRouter.post('/verifyStripe', authUser, verifyStripe);
orderRouter.post('/verifyRazorpay', authUser, verifyRazorpay);

export default orderRouter;
