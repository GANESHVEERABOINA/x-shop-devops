import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  items: { type: Array, required: true },
  amount: { type: Number, required: true, min: 0 },
  deliveryFee: { type: Number, default: 10, min: 0 },
  discountAmount: { type: Number, default: 0, min: 0 },
  couponCode: { type: String, default: '' },
  address: { type: Object, required: true },
  status: { type: String, required: true, default: 'Order Placed' },
  statusHistory: {
    type: Array,
    default: () => [
      {
        status: 'Order Placed',
        date: Date.now(),
        note: 'Your order has been placed successfully.',
      },
    ],
  },
  paymentMethod: { type: String, required: true },
  payment: { type: Boolean, required: true, default: false },
  paymentSimulation: { type: String, enum: ['succeeded'] },
  checkoutFingerprint: { type: String, select: false },
  stripeSessionId: { type: String, default: '' },
  razorpayOrderId: { type: String, default: '' },
  date: { type: Number, required: true },
});

orderSchema.index({ userId: 1, date: -1 });
orderSchema.index({ date: -1 });

const orderModel = mongoose.models.order || mongoose.model('order', orderSchema);
export default orderModel;
