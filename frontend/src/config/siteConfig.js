// Verified public storefront configuration (never store secrets or credentials here).
export const siteConfig = {
  storeName: 'X·SHOP',
  tagline:
    'Contemporary ready-to-wear clothing designed with architectural clarity, natural proportions, and straightforward online ordering across India.',
  currency: '₹',
  // Public reference aligned with backend/controllers/orderController.js (deliveryCharge = 10);
  // final order subtotals, coupon discounts, and totals remain server-authoritative.
  standardDeliveryFee: 10,
  contact: {
    phone: import.meta.env.VITE_SUPPORT_PHONE || '+91 (40) 555-0132',
    phoneHref: import.meta.env.VITE_SUPPORT_PHONE_HREF || 'tel:+91405550132',
    email: import.meta.env.VITE_SUPPORT_EMAIL || 'support@xshop.com',
    shortHours: 'Mon–Sat, 9 AM – 7 PM IST',
    hours: 'Monday to Saturday, 9:00 AM – 7:00 PM IST',
    cityLine: 'HITEC City, Hyderabad 500081, India',
    address: 'HITEC City, Hyderabad, Telangana 500081, India',
  },
  // Verified against backend/controllers/orderController.js and Checkout UI
  supportedPaymentMethods: [
    { id: 'razorpay', label: 'Razorpay', category: 'gateway' },
    { id: 'stripe', label: 'Stripe', category: 'gateway' },
    { id: 'visa', label: 'Visa', category: 'card' },
    { id: 'mastercard', label: 'Mastercard', category: 'card' },
    { id: 'cod', label: 'Cash on Delivery', category: 'offline' },
  ],
};

export const isCustomerAuthFailure = (payload, status) => {
  if (status === 401) return true;
  if (!payload || payload.success !== false) return false;
  const msg = String(payload.message || '').toLowerCase();
  return (
    msg.includes('not authorized') ||
    msg.includes('invalid token') ||
    msg.includes('jwt expired') ||
    msg.includes('jwt malformed')
  );
};

export const getSafeClientMessage = (error, fallback) => {
  const status = error?.response?.status;
  const msg = error?.response?.data?.message;
  if (status >= 400 && status < 500 && typeof msg === 'string' && msg.trim()) {
    return msg;
  }
  return fallback;
};
