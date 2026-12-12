const CAPABILITIES = Object.freeze({
  catalog: ['Primary Admin', 'Manager', 'Inventory Manager'],
  fulfillment: ['Primary Admin', 'Manager', 'Order Manager'],
  finance: ['Primary Admin', 'Manager'],
  discounts: ['Primary Admin', 'Manager'],
  team: ['Primary Admin'],
});

export function canPerform(profile, capability) {
  return Boolean(profile && Object.hasOwn(CAPABILITIES, capability) && CAPABILITIES[capability].includes(profile.role));
}

export const isDemoOrder = (order) => order?.paymentMethod === 'Demo';
export const realOrders = (orders) => orders.filter((order) => !isDemoOrder(order));
export const paymentStatus = (order) => isDemoOrder(order) ? 'Simulation only' : order?.payment ? 'Paid' : 'Pending';

export function encodeCsv(rows) {
  return rows.map((row) => row.map((value) => {
    const text = String(value ?? '');
    const safe = typeof value !== 'number' && (/^\s*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text))
      ? "'" + text
      : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
}
