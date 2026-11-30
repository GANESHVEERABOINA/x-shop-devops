import { describe, it, before, after, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { isOriginPermitted } from '../utils/security.js';
import userModel from '../models/userModel.js';
import adminModel from '../models/adminModel.js';
import productModel from '../models/productModel.js';
import orderModel from '../models/orderModel.js';
import couponModel from '../models/couponModel.js';

const TEST_SECRET = 'test_only_signing_key_for_unit_suite_32bytes';
const PRIMARY_EMAIL = 'admin@xshop.com';

const oid = (suffix) => `507f1f77bcf86cd7994390${suffix}`;

describe('X-SHOP Backend Security, Auth, RBAC, and Order Integrity Suite', () => {
  let server;
  let baseUrl;
  let dbReady = true;

  before(async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.ADMIN_EMAIL = PRIMARY_EMAIL;
    process.env.ADMIN_PASSWORD = 'PrimaryAdminTestPassword!9';
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.FRONTEND_URL;
    delete process.env.CORS_ALLOWED_ORIGINS;

    const app = createApp({
      checkDatabaseReady: () => dbReady,
      enableRateLimit: false,
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  afterEach(() => {
    mock.restoreAll();
    dbReady = true;
    delete process.env.FRONTEND_URL;
    delete process.env.CORS_ALLOWED_ORIGINS;
  });

  it('declares wishlist persistence path on userModel schema', () => {
    assert.ok(userModel.schema.path('wishlist'), 'wishlist field must exist in userSchema');
    assert.ok(orderModel.schema.path('deliveryFee'), 'deliveryFee field must exist in orderSchema');
  });

  it('serves /healthz, /readyz states, and Helmet security headers without crashing when gateway keys absent', async () => {
    const resOk = await fetch(`${baseUrl}/healthz`);
    assert.equal(resOk.status, 200);
    assert.equal(resOk.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(await resOk.json(), { status: 'ok' });

    const readyRes = await fetch(`${baseUrl}/readyz`);
    assert.equal(readyRes.status, 200);

    dbReady = false;
    const notReadyRes = await fetch(`${baseUrl}/readyz`);
    assert.equal(notReadyRes.status, 503);
  });

  it('enforces CORS allowlist and avoids wildcard credentials leak', async () => {
    process.env.FRONTEND_URL = 'https://shop.xshop.example';
    mock.method(productModel, 'find', async () => []);

    const evilRes = await fetch(`${baseUrl}/api/product/list`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(evilRes.headers.get('access-control-allow-origin'), null);

    const allowedRes = await fetch(`${baseUrl}/api/product/list`, {
      headers: { Origin: 'https://shop.xshop.example' },
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://shop.xshop.example');
    assert.equal(allowedRes.headers.get('access-control-allow-credentials'), 'true');
  });

  it('auto-permits cross-port loopback and same-host Docker origins in production when FRONTEND_URL is unset while rejecting external sites', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    delete process.env.FRONTEND_URL;
    delete process.env.CORS_ALLOWED_ORIGINS;
    mock.method(productModel, 'find', async () => []);

    try {
      const dockerLocalRes = await fetch(`${baseUrl}/api/product/list`, {
        headers: { Origin: 'http://localhost:8000' },
      });
      assert.equal(dockerLocalRes.status, 200);
      assert.equal(dockerLocalRes.headers.get('access-control-allow-origin'), 'http://localhost:8000');

      const sameHostnameRes = await fetch(`${baseUrl}/api/product/list`, {
        headers: { 'X-Forwarded-Host': '13.201.44.10:4000', Origin: 'http://13.201.44.10:8000' },
      });
      assert.equal(sameHostnameRes.status, 200);
      assert.equal(sameHostnameRes.headers.get('access-control-allow-origin'), 'http://13.201.44.10:8000');

      assert.equal(
        isOriginPermitted('http://13.201.44.10:8000', { headers: { host: '13.201.44.10:4000' } }),
        true
      );

      const externalRes = await fetch(`${baseUrl}/api/product/list`, {
        headers: { 'X-Forwarded-Host': '13.201.44.10:4000', Origin: 'https://evil.example' },
      });
      assert.equal(externalRes.headers.get('access-control-allow-origin'), null);
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it('rejects NoSQL operator injection and returns identical 401 messages on customer login', async () => {
    mock.method(userModel, 'findOne', async () => null);

    const injRes = await fetch(`${baseUrl}/api/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: { $ne: '' }, password: 'any' }),
    });
    assert.equal(injRes.status, 401);
    const injBody = await injRes.json();
    assert.equal(injBody.message, 'Invalid email or password');

    const missRes = await fetch(`${baseUrl}/api/user/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong' }),
    });
    assert.equal(missRes.status, 401);
    assert.deepEqual(await missRes.json(), injBody);
  });

  it('issues expiring JWTs for Primary Admin and rejects legacy concatenated string tokens', async () => {
    const loginRes = await fetch(`${baseUrl}/api/user/admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: PRIMARY_EMAIL, password: 'PrimaryAdminTestPassword!9' }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.equal(loginData.success, true);

    const decoded = jwt.verify(loginData.token, TEST_SECRET);
    assert.ok(typeof decoded.exp === 'number' && decoded.exp > decoded.iat, 'JWT must have exp claim');

    const legacyToken = jwt.sign(PRIMARY_EMAIL + process.env.ADMIN_PASSWORD, TEST_SECRET);
    const legacyRes = await fetch(`${baseUrl}/api/admin/me`, {
      headers: { token: legacyToken },
    });
    assert.equal(legacyRes.status, 401);
  });

  it('enforces secondary admin RBAC permissions on protected routes', async () => {
    const makeSecondaryToken = (id) => jwt.sign({ id }, TEST_SECRET, { expiresIn: '1h' });

    const rolesMap = new Map([
      [oid('11'), { _id: oid('11'), name: 'View Only', email: 'viewer@xshop.com', role: 'Viewer' }],
      [oid('12'), { _id: oid('12'), name: 'Order Ops', email: 'orders@xshop.com', role: 'Order Manager' }],
      [oid('13'), { _id: oid('13'), name: 'Catalog Ops', email: 'inv@xshop.com', role: 'Inventory Manager' }],
    ]);

    mock.method(adminModel, 'findById', (id) => ({
      select: async () => rolesMap.get(String(id)) || null,
    }));

    const viewerToken = makeSecondaryToken(oid('11'));
    const viewerProdRes = await fetch(`${baseUrl}/api/product/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: viewerToken },
      body: JSON.stringify({ id: oid('21') }),
    });
    assert.equal(viewerProdRes.status, 403);

    const viewerOrderRes = await fetch(`${baseUrl}/api/order/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: viewerToken },
      body: JSON.stringify({ orderId: oid('31'), status: 'Packing' }),
    });
    assert.equal(viewerOrderRes.status, 403);

    const orderMgrToken = makeSecondaryToken(oid('12'));
    const mgrProdRes = await fetch(`${baseUrl}/api/product/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: orderMgrToken },
      body: JSON.stringify({ id: oid('21') }),
    });
    assert.equal(mgrProdRes.status, 403);

    mock.method(orderModel, 'findById', async () => null);
    const mgrOrderStatusRes = await fetch(`${baseUrl}/api/order/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: orderMgrToken },
      body: JSON.stringify({ orderId: oid('31'), status: 'Packing' }),
    });
    assert.equal(mgrOrderStatusRes.status, 404);

    const invToken = makeSecondaryToken(oid('13'));
    mock.method(productModel, 'findByIdAndUpdate', async () => ({ _id: oid('21'), soldOut: true }));
    const invProdUpdate = await fetch(`${baseUrl}/api/product/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: invToken },
      body: JSON.stringify({ id: oid('21'), soldOut: true }),
    });
    assert.equal(invProdUpdate.status, 200);
  });

  it('ignores client-supplied prices in placeOrder, enforces DB pricing, and blocks unverified UPI payment', async () => {
    const userId = oid('41');
    const userToken = jwt.sign({ id: userId }, TEST_SECRET, { expiresIn: '1h' });
    const prodId = oid('51');

    const upiRes = await fetch(`${baseUrl}/api/order/place`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: userToken },
      body: JSON.stringify({
        paymentMethod: 'UPI',
        items: [{ _id: prodId, size: 'M', quantity: 1, price: 1 }],
        address: { street: '1 Road', city: 'Hyderabad', phone: '9876543210' },
      }),
    });
    assert.equal(upiRes.status, 400);

    mock.method(productModel, 'find', async () => [
      {
        _id: prodId,
        name: 'Midnight Wool Coat',
        price: 4990,
        image: ['https://cdn.example/coat.webp'],
        category: 'Women',
        subCategory: 'Winterwear',
        sizes: ['M', 'L'],
        soldOut: false,
      },
    ]);

    let savedOrderPayload = null;
    mock.method(orderModel.prototype, 'save', async function () {
      savedOrderPayload = this.toObject();
      return this;
    });
    mock.method(userModel, 'findById', async () => ({
      _id: userId,
      cartData: { [prodId]: { M: 2 } },
      addresses: [],
      save: async () => {},
    }));

    const codRes = await fetch(`${baseUrl}/api/order/place`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: userToken },
      body: JSON.stringify({
        paymentMethod: 'COD',
        items: [{ _id: prodId, size: 'M', quantity: 2, price: 1 }],
        address: { street: '1 Road', city: 'Hyderabad', phone: '9876543210' },
      }),
    });
    assert.equal(codRes.status, 201);
    assert.ok(savedOrderPayload, 'Order must be saved');
    assert.equal(savedOrderPayload.amount, 9990, 'Must use authoritative DB price 4990*2 + 10 delivery');
    assert.equal(savedOrderPayload.deliveryFee, 10);
    assert.equal(savedOrderPayload.payment, false);
  });

  it('blocks Stripe cross-user order deletion IDOR and unauthenticated coupon enumeration', async () => {
    const attackerToken = jwt.sign({ id: oid('61') }, TEST_SECRET, { expiresIn: '1h' });
    const victimOrderId = oid('62');

    let deletedCalled = false;
    mock.method(orderModel, 'findById', async () => ({
      _id: victimOrderId,
      userId: oid('69'),
      paymentMethod: 'Stripe',
      payment: false,
      amount: 5000,
    }));
    mock.method(orderModel, 'findOneAndDelete', async () => {
      deletedCalled = true;
      return null;
    });

    const idorDeleteRes = await fetch(`${baseUrl}/api/order/verifyStripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: attackerToken },
      body: JSON.stringify({ orderId: victimOrderId, success: 'false' }),
    });
    assert.equal(idorDeleteRes.status, 403);
    assert.equal(deletedCalled, false);

    const idorPaidRes = await fetch(`${baseUrl}/api/order/verifyStripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: attackerToken },
      body: JSON.stringify({ orderId: victimOrderId, success: 'true' }),
    });
    assert.equal(idorPaidRes.status, 403);

    const unauthCouponRes = await fetch(`${baseUrl}/api/coupon/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'WELCOME15', subtotal: 5000 }),
    });
    assert.equal(unauthCouponRes.status, 401);
  });

  it('rejects prototype pollution keys in cart, enforces 8-char admin passwords, and returns 503 safely when Stripe key missing', async () => {
    const userToken = jwt.sign({ id: oid('71') }, TEST_SECRET, { expiresIn: '1h' });
    const cartProtoRes = await fetch(`${baseUrl}/api/cart/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: userToken },
      body: JSON.stringify({ itemId: '__proto__', size: 'M', quantity: 1 }),
    });
    assert.equal(cartProtoRes.status, 400);

    const primaryToken = jwt.sign(
      { name: 'Primary Admin', email: PRIMARY_EMAIL, role: 'Primary Admin', isPrimary: true },
      TEST_SECRET,
      { expiresIn: '1h' }
    );
    const shortPwdRes = await fetch(`${baseUrl}/api/admin/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: primaryToken },
      body: JSON.stringify({ name: 'Test Admin', email: 'new@xshop.com', password: 'short', role: 'Manager' }),
    });
    assert.equal(shortPwdRes.status, 400);

    const stripeUnavailRes = await fetch(`${baseUrl}/api/order/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', token: userToken },
      body: JSON.stringify({
        items: [{ _id: oid('81'), size: 'M', quantity: 1 }],
        address: { street: '1 Road', city: 'Hyderabad', phone: '9876543210' },
      }),
    });
    assert.equal(stripeUnavailRes.status, 503);
  });

  it('exposes sanitized health check response without internal server telemetry', async () => {
    const primaryToken = jwt.sign(
      { name: 'Primary Admin', email: PRIMARY_EMAIL, role: 'Primary Admin', isPrimary: true },
      TEST_SECRET,
      { expiresIn: '1h' }
    );
    const res = await fetch(`${baseUrl}/api/admin/health`, {
      headers: { token: primaryToken },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.backend.nodeVersion, undefined);
    assert.equal(body.backend.memoryMB, undefined);
    assert.equal(body.database.name, undefined);
    assert.equal(body.adminAuth.email, undefined);
    assert.equal(mongoose.connection.readyState, 0);
  });

  it('enforces auth rate limits when enabled', async () => {
    const rateLimitedApp = createApp({ checkDatabaseReady: () => true, enableRateLimit: true });
    const rlServer = await new Promise((resolve) => {
      const s = rateLimitedApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    const rlUrl = `http://127.0.0.1:${rlServer.address().port}`;
    mock.method(couponModel, 'findOne', async () => null);
    mock.method(userModel, 'findOne', async () => null);

    try {
      let lastStatus = 200;
      for (let i = 0; i < 27; i += 1) {
        const r = await fetch(`${rlUrl}/api/user/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@example.com', password: 'wrong' }),
        });
        lastStatus = r.status;
      }
      assert.equal(lastStatus, 429);
    } finally {
      await new Promise((resolve) => rlServer.close(resolve));
    }
  });
});
