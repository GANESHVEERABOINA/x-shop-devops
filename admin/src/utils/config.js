// In production with Ingress/reverse-proxy, use relative path ("").
// In local dev server (port 5174), fallback to http://localhost:4000.
export const backendUrl =
  import.meta.env.VITE_BACKEND_URL !== undefined
    ? import.meta.env.VITE_BACKEND_URL
    : window.location.hostname === 'localhost' && window.location.port === '5174'
    ? 'http://localhost:4000'
    : '';

export const currency = '₹';
export const STANDARD_SHIPPING_FEE = 10;
export const ADMIN_SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'support@xshop.com';

export const AUTHORIZED_ADMIN_ROLES = [
  'Primary Admin',
  'Manager',
  'Inventory Manager',
  'Order Manager',
  'Viewer',
];

export const CATALOG_MANAGEMENT_ROLES = ['Primary Admin', 'Manager', 'Inventory Manager'];

export const canManageCatalog = (profile) => {
  if (!profile) return true; // Preserves access while profile loads; backend enforces adminAuth
  if (profile.isPrimary) return true;
  return CATALOG_MANAGEMENT_ROLES.includes(profile.role);
};

export const formatCurrency = (val) => {
  const num = Number(val);
  const safe = Number.isFinite(num) ? num : 0;
  return `${currency}${safe.toLocaleString('en-IN')}`;
};

export const isAuthFailureResponse = (payload) => {
  if (!payload || payload.success !== false) return false;
  const msg = String(payload.message || '').toLowerCase();
  return (
    msg.includes('not authorized') ||
    msg.includes('revoked') ||
    msg.includes('jwt expired') ||
    msg.includes('invalid token') ||
    msg.includes('invalid signature') ||
    msg.includes('jwt malformed')
  );
};

export const getSafeAdminErrorMessage = (error, fallback) => {
  const status = error?.response?.status;
  const msg = error?.response?.data?.message;
  if (status >= 400 && status < 500 && typeof msg === 'string' && msg.trim()) {
    return msg;
  }
  return fallback;
};
