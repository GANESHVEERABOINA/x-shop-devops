import { STANDARD_SHIPPING_FEE } from './config';

const DAY_MS = 24 * 60 * 60 * 1000;

export const RANGE_OPTIONS = [
  { key: '7D', label: 'Last 7 days', days: 7 },
  { key: '30D', label: 'Last 30 days', days: 30 },
  { key: '90D', label: 'Last 90 days', days: 90 },
  { key: 'ALL', label: 'All time', days: null },
];

export const getStartOfDayMs = (dateObj = new Date()) => {
  const d = new Date(dateObj);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const filterOrdersByRange = (orders, rangeKey, nowMs = Date.now()) => {
  const opt = RANGE_OPTIONS.find((r) => r.key === rangeKey);
  if (!opt || !opt.days) return orders;
  const startCutoff = getStartOfDayMs(new Date(nowMs - (opt.days - 1) * DAY_MS));
  return orders.filter((o) => Number(o.date) >= startCutoff);
};

export const getPreviousPeriodOrders = (orders, rangeKey, nowMs = Date.now()) => {
  const opt = RANGE_OPTIONS.find((r) => r.key === rangeKey);
  if (!opt || !opt.days) return [];
  const currentStart = getStartOfDayMs(new Date(nowMs - (opt.days - 1) * DAY_MS));
  const prevStart = currentStart - opt.days * DAY_MS;
  return orders.filter((o) => {
    const ts = Number(o.date);
    return ts >= prevStart && ts < currentStart;
  });
};

export const computePeriodDeltaPct = (currentVal, previousVal) => {
  if (!previousVal || previousVal <= 0) return null;
  return Math.round(((currentVal - previousVal) / previousVal) * 100);
};

export const computeOrderShipping = (order) => {
  if (!order || order.status === 'Cancelled') return 0;
  if (typeof order.deliveryFee === 'number' && Number.isFinite(order.deliveryFee)) {
    return Math.max(0, order.deliveryFee);
  }
  if (typeof order.shipping === 'number' && Number.isFinite(order.shipping)) {
    return Math.max(0, order.shipping);
  }
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0) return 0;
  const itemsSubtotal = items.reduce(
    (s, it) => s + Number(it.price || 0) * Number(it.quantity || 1),
    0
  );
  const total = Number(order.amount || 0);
  if (!Number.isFinite(total) || total <= 0) return 0;
  if (total >= itemsSubtotal) {
    return Math.max(0, total - itemsSubtotal);
  }
  // When a coupon discount reduced total below items subtotal, backend orderController
  // still adds flat standard shipping on top of the discounted subtotal.
  return total >= STANDARD_SHIPPING_FEE ? STANDARD_SHIPPING_FEE : 0;
};

export const computeKpis = (ordersInRange, products = []) => {
  const safeOrders = Array.isArray(ordersInRange) ? ordersInRange : [];
  const safeProducts = Array.isArray(products) ? products : [];
  const nonCancelled = safeOrders.filter((o) => o.status !== 'Cancelled');
  const grossSales = nonCancelled.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const shippingRevenue = nonCancelled.reduce((sum, o) => sum + computeOrderShipping(o), 0);
  const netMerchandiseSales = Math.max(0, grossSales - shippingRevenue);
  const confirmedPaidSales = nonCancelled
    .filter((o) => Boolean(o.payment))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const pendingCodSales = nonCancelled
    .filter((o) => !o.payment && o.paymentMethod === 'COD')
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
  const unpaidOnlineOrders = nonCancelled.filter(
    (o) => !o.payment && o.paymentMethod !== 'COD'
  );
  const aov = nonCancelled.length > 0 ? Math.round(grossSales / nonCancelled.length) : 0;

  return {
    totalOrders: safeOrders.length,
    nonCancelledCount: nonCancelled.length,
    deliveredCount: safeOrders.filter((o) => o.status === 'Delivered').length,
    cancelledCount: safeOrders.filter((o) => o.status === 'Cancelled').length,
    pendingConfirmationCount: safeOrders.filter((o) => o.status === 'Order Placed').length,
    unfulfilledCount: safeOrders.filter((o) =>
      ['Order Placed', 'Packing', 'Shipped', 'Out for delivery'].includes(o.status)
    ).length,
    grossSales,
    shippingRevenue,
    netMerchandiseSales,
    confirmedPaidSales,
    pendingCodSales,
    unpaidOnlineOrders,
    aov,
    totalProducts: safeProducts.length,
    soldOutCount: safeProducts.filter((p) => Boolean(p.soldOut)).length,
  };
};

export const buildRevenueSeries = (nonCancelledOrders, rangeKey, nowMs = Date.now()) => {
  const now = new Date(nowMs);
  const todayStart = getStartOfDayMs(now);

  if (rangeKey === '7D') {
    const bucketCount = 7;
    const labels = [];
    const values = new Array(bucketCount).fill(0);
    const counts = new Array(bucketCount).fill(0);

    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(todayStart - i * DAY_MS);
      labels.push(d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));
    }

    nonCancelledOrders.forEach((o) => {
      const orderDay = getStartOfDayMs(new Date(Number(o.date)));
      const diffDays = Math.floor((todayStart - orderDay) / DAY_MS);
      if (diffDays >= 0 && diffDays < bucketCount) {
        const idx = bucketCount - 1 - diffDays;
        values[idx] += Number(o.amount || 0);
        counts[idx] += 1;
      }
    });

    return { labels, values, counts, maxVal: Math.max(...values, 100) };
  }

  if (rangeKey === '30D' || rangeKey === '90D') {
    const totalDays = rangeKey === '30D' ? 30 : 90;
    const bucketCount = 6;
    const bucketDays = totalDays / bucketCount; // 5 days for 30D, 15 days for 90D
    const startMs = todayStart - (totalDays - 1) * DAY_MS;
    const labels = [];
    const values = new Array(bucketCount).fill(0);
    const counts = new Array(bucketCount).fill(0);

    for (let i = 0; i < bucketCount; i++) {
      const d = new Date(startMs + i * bucketDays * DAY_MS);
      labels.push(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
    }

    nonCancelledOrders.forEach((o) => {
      const ts = Number(o.date);
      if (ts < startMs || ts > nowMs) return;
      const idx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor((ts - startMs) / (bucketDays * DAY_MS)))
      );
      values[idx] += Number(o.amount || 0);
      counts[idx] += 1;
    });

    return { labels, values, counts, maxVal: Math.max(...values, 100) };
  }

  // ALL: last 6 calendar months
  const bucketCount = 6;
  const labels = [];
  const values = new Array(bucketCount).fill(0);
  const counts = new Array(bucketCount).fill(0);

  for (let i = bucketCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
  }

  nonCancelledOrders.forEach((o) => {
    const od = new Date(Number(o.date));
    const monthDiff =
      (now.getFullYear() - od.getFullYear()) * 12 + (now.getMonth() - od.getMonth());
    if (monthDiff >= 0 && monthDiff < bucketCount) {
      const idx = bucketCount - 1 - monthDiff;
      values[idx] += Number(o.amount || 0);
      counts[idx] += 1;
    }
  });

  return { labels, values, counts, maxVal: Math.max(...values, 100) };
};
