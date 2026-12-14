import { it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStripeMerchandise } from '../utils/stripeAmounts.js';

const total = (lines) => lines.reduce((sum, line) => sum + line.price_data.unit_amount * line.quantity, 0);
it('allocates exact paise when proportional discount cannot divide evenly per unit', () => {
  const items = [{ name: 'Shirt', price: 123.49, quantity: 3 }, { name: 'Coat', price: 500.29, quantity: 2 }];
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const desired = Math.round((subtotal - 27) * 100);
  const lines = buildStripeMerchandise(items, subtotal, desired, 'inr');
  assert.equal(total(lines), desired);
  assert.ok(lines.every((line) => Number.isInteger(line.price_data.unit_amount) && line.price_data.unit_amount > 0));
});
it('does not invent a merchandise charge after a full discount', () => {
  assert.deepEqual(buildStripeMerchandise([{ name: 'Shirt', price: 200, quantity: 2 }], 400, 0, 'inr'), []);
});
it('retains per-unit presentation when allocated amount is divisible', () => {
  const [line] = buildStripeMerchandise([{ name: 'Shirt', price: 50, quantity: 3 }], 150, 12000, 'inr');
  assert.equal(line.quantity, 3);
  assert.equal(line.price_data.unit_amount, 4000);
});
