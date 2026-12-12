import { after, afterEach, before, beforeEach, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import couponModel from '../models/couponModel.js';
import orderModel from '../models/orderModel.js';
import productModel from '../models/productModel.js';
import userModel from '../models/userModel.js';

const user = '507f1f77bcf86cd799439011';
const otherUser = '507f1f77bcf86cd799439012';
const product = '507f1f77bcf86cd799439013';
const testSecret = 'test_only_signing_key_for_http_suite';
const token = (id) => jwt.sign({ id }, testSecret, { expiresIn: '5m' });
const key = 'test-demo-checkout-attempt-001';
const cart = { couponCode: 'SAVE10', items: [{ _id: product, size: 'M', quantity: 2, price: 1 }], address: { street: 'Test Road', city: 'Test City', phone: '1234567890' } };
let base, server;

before(async () => {
  process.env.JWT_SECRET = testSecret;
  process.env.FRONTEND_URL = 'http://localhost:5173';
  server = await new Promise((resolve) => {
    const http = createApp({ enableRateLimit: false }).listen(0, '127.0.0.1', () => resolve(http));
  });
  base = `http://127.0.0.1:${server.address().port}/api/order`;
});
after(() => new Promise((resolve) => server.close(resolve)));
beforeEach(() => {
  process.env.NODE_ENV = 'development';
  process.env.XSHOP_DEMO_PAYMENT = '1';
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/xshop';
});
afterEach(() => mock.restoreAll());

const post = (body = cart, session, attemptKey = key) => fetch(`${base}/demo`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': attemptKey, ...(session ? { token: session } : {}) }, body: JSON.stringify(body),
});

it('keeps demo unavailable in production, without opt-in, and with a nonlocal database', async () => {
  process.env.NODE_ENV = 'production';
  assert.deepEqual(await (await fetch(`${base}/payment-options`)).json(), { success: true, demoEnabled: false });
  assert.equal((await post(cart, token(user))).status, 404);
  process.env.NODE_ENV = 'development';
  process.env.MONGODB_URI = 'mongodb+srv://example.invalid/xshop';
  assert.equal((await post(cart, token(user))).status, 404);
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/xshop';
  delete process.env.XSHOP_DEMO_PAYMENT;
  assert.equal((await post(cart, token(user))).status, 404);
});

it('requires authentication and a request key; admits browser preflight for the configured origin', async () => {
  assert.deepEqual(await (await fetch(`${base}/payment-options`)).json(), { success: true, demoEnabled: true });
  assert.equal((await post()).status, 401);
  assert.equal((await post(cart, token(user), '')).status, 400);
  const response = await fetch(`${base}/demo`, { method: 'OPTIONS', headers: {
    Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,idempotency-key,token',
  } });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.match(response.headers.get('access-control-allow-headers'), /idempotency-key/i);
});

it('deduplicates concurrent checkout, computes trusted amounts, and never records a real payment', async () => {
  const saved = new Map();
  mock.method(userModel, 'exists', async () => ({ _id: user }));
  mock.method(productModel, 'find', async () => [{ _id: product, name: 'Test coat', price: 2000, sizes: ['M'], soldOut: false }]);
  mock.method(couponModel, 'findOne', async () => ({ discountType: 'percent', discountValue: 10 }));
  const reserve = mock.method(couponModel, 'findOneAndUpdate', async () => null);
  mock.method(orderModel, 'findById', (id) => ({ select: async () => saved.get(id) }));
  mock.method(orderModel, 'create', async (payload) => {
    if (saved.has(payload._id)) throw Object.assign(new Error('duplicate'), { code: 11000 });
    saved.set(payload._id, payload);
  });
  const clearCart = mock.method(userModel, 'findByIdAndUpdate', async () => { throw Error('post-save cart cleanup failed'); });
  const results = await Promise.all([post(cart, token(user)), post(cart, token(user))]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 201]);
  const [left, right] = await Promise.all(results.map((r) => r.json()));
  assert.equal(left.orderId, right.orderId);
  assert.equal(left.demo, true);
  assert.equal(left.paymentSimulation, 'succeeded');
  assert.equal(saved.size, 1);
  assert.equal(saved.get(left.orderId).payment, false);
  assert.equal(saved.get(left.orderId).amount, 3610);
  assert.equal(reserve.mock.callCount(), 0);
  assert.equal(clearCart.mock.callCount(), 1);
  assert.equal((await post({ ...cart, address: { ...cart.address, street: 'Different Road' } }, token(user))).status, 409);
  const other = await (await post(cart, token(otherUser))).json();
  assert.notEqual(other.orderId, left.orderId);
});

it('keeps Demo orders out of fulfillment even for a Primary Admin', async () => {
  process.env.ADMIN_EMAIL = 'primary@example.test';
  const admin = jwt.sign({ email: process.env.ADMIN_EMAIL, isPrimary: true }, testSecret, { expiresIn: '5m' });
  const save = mock.fn();
  mock.method(orderModel, 'findById', async () => ({ paymentMethod: 'Demo', status: 'Order Placed', save }));
  const response = await fetch(`${base}/status`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', token: admin }, body: JSON.stringify({ orderId: product, status: 'Shipped' }),
  });
  assert.equal(response.status, 409);
  assert.equal(save.mock.callCount(), 0);
});
