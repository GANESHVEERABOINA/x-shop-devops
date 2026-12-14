import assert from 'node:assert/strict';
import test from 'node:test';
import { canPerform, encodeCsv, isDemoOrder, paymentStatus, realOrders } from '../src/utils/operations.mjs';

test('application actions are opt-in for verified roles and fail closed', () => {
  for (const action of ['catalog', 'fulfillment', 'finance', 'discounts', 'team']) {
    assert.equal(canPerform(null, action), false);
    assert.equal(canPerform({ role: 'Viewer' }, action), false);
    assert.equal(canPerform({ role: 'Primary Admin' }, action), true);
  }
  assert.equal(canPerform({ role: 'Manager' }, 'team'), false);
  assert.equal(canPerform({ role: 'Inventory Manager' }, 'catalog'), true);
  assert.equal(canPerform({ role: 'Inventory Manager' }, 'fulfillment'), false);
  assert.equal(canPerform({ role: 'Order Manager' }, 'fulfillment'), true);
  assert.equal(canPerform({ role: 'Order Manager' }, 'finance'), false);
  assert.equal(canPerform({ role: 'Primary Admin' }, 'toString'), false);
});

test('demo orders never enter business totals and never appear paid', () => {
  const ordinary = { paymentMethod: 'COD', payment: true };
  const demo = { paymentMethod: 'Demo', payment: false, paymentSimulation: 'succeeded' };
  assert.equal(isDemoOrder(demo), true);
  assert.equal(paymentStatus(demo), 'Simulation only');
  assert.equal(paymentStatus(ordinary), 'Paid');
  assert.deepEqual(realOrders([demo, ordinary]), [ordinary]);
});

test('CSV cells remain quoted and user text cannot become a spreadsheet formula', () => {
  const lines = encodeCsv([['Customer', 'Phone', 'Amount'], ['   =2+2', '+91', -10], ['quoted,"name"', null, 20]]);
  assert.equal(lines, '"Customer","Phone","Amount"\r\n"\'   =2+2","\'+91","-10"\r\n"quoted,""name""","","20"');
  assert.equal(encodeCsv([['\tordinary', '\nordinary', '@foo', '-foo']]), '"\'\tordinary","\'\nordinary","\'@foo","\'-foo"');
});
