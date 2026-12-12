import { after, afterEach, before, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import productModel from '../models/productModel.js';
import userModel from '../models/userModel.js';

const user = '507f1f77bcf86cd799439011';
const product = '507f1f77bcf86cd799439013';
const testSecret = 'test_only_cart_signing_key_for_suite';
let base, server, token;

before(async () => {
  process.env.JWT_SECRET = testSecret;
  token = jwt.sign({ id: user }, testSecret, { expiresIn: '5m' });
  server = await new Promise((resolve) => {
    const http = createApp({ enableRateLimit: false }).listen(0, '127.0.0.1', () => resolve(http));
  });
  base = `http://127.0.0.1:${server.address().port}/api/cart`;
});
after(() => new Promise((resolve) => server.close(resolve)));
afterEach(() => mock.restoreAll());

const post = (route, payload) => fetch(`${base}/${route}`, {
  method: 'POST', headers: { token, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
});

it('validates availability and variants before positive writes', async () => {
  const write = mock.method(userModel, 'updateOne', async () => ({ matchedCount:1 }));
  const catalog = mock.method(productModel, 'findById', async () => ({ sizes:['S'], soldOut:false }));
  assert.equal((await post('add', { itemId:product, size:'L' })).status, 400);
  assert.equal((await post('update', { itemId:product, size:'L', quantity:1 })).status, 400);
  assert.equal((await post('update', { itemId:product, size:'S', quantity:null })).status, 400);
  catalog.mock.mockImplementation(async () => ({ sizes:['S'], soldOut:true }));
  assert.equal((await post('add', { itemId:product, size:'S' })).status, 400);
  assert.equal(write.mock.callCount(), 0);
});

it('updates only the requested variant, and permits stale rows to be removed', async () => {
  mock.method(productModel, 'findById', async () => ({ sizes:['S'], soldOut:false }));
  const write = mock.method(userModel, 'updateOne', async () => ({ matchedCount:1 }));
  assert.equal((await post('add', { itemId:product, size:'S' })).status, 200);
  assert.equal((await post('update', { itemId:product, size:'S', quantity:'4' })).status, 200);
  const catalog = mock.method(productModel, 'findById', async () => null);
  assert.equal((await post('update', { itemId:product, size:'S', quantity:0 })).status, 200);
  assert.equal(catalog.mock.callCount(), 0);
  const path = `cartData.${product}.S`;
  assert.deepEqual(write.mock.calls[0].arguments, [{ _id:user, $or:[{ [path]:{ $exists:false } },{ [path]:{ $lt:99 } }] },{ $inc:{ [path]:1 } }]);
  assert.deepEqual(write.mock.calls[1].arguments, [{ _id:user },{ $set:{ [path]:4 } }]);
  assert.deepEqual(write.mock.calls[2].arguments, [{ _id:user },{ $unset:{ [path]:1 } }]);
});

it('retries fractional sizes using a literal-key snapshot when contention changes the cart', async () => {
  mock.method(productModel, 'findById', async () => ({ sizes:['7.5'], soldOut:false }));
  let reads = 0;
  mock.method(userModel, 'findById', () => ({ select: () => ({ lean: async () => {
    reads += 1;
    return { cartData:{ [product]:{ '7.5':reads, '8':reads + 1 } } };
  } }) }));
  const write = mock.method(userModel, 'updateOne', async () => ({ matchedCount:Number(reads > 1) }));
  assert.equal((await post('add', { itemId:product, size:'7.5' })).status, 200);
  assert.equal(write.mock.callCount(), 2);
  assert.deepEqual(write.mock.calls[1].arguments[1], { $set:{ cartData:{ [product]:{ '7.5':3, '8':3 } } } });
});
