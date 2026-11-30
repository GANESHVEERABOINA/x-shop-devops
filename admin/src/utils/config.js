// Same-origin API routing is owned by the deployment gateway.
export const backendUrl = '';
export let ADMIN_SUPPORT_EMAIL = 'support@xshop.com';
export const loadPublicConfig = async () => {
  try {
    const response = await fetch('/api/config/public', { signal: AbortSignal.timeout(4000), cache: 'no-store' });
    if (!response.ok) return;
    const payload = await response.json();
    if (payload?.success && typeof payload.config?.supportEmail === 'string' && payload.config.supportEmail) {
      ADMIN_SUPPORT_EMAIL = payload.config.supportEmail;
    }
  } catch {
    console.warn('[X-SHOP Admin] Public configuration unavailable');
  }
};

export const currency = '₹';
export const STANDARD_SHIPPING_FEE = 10;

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
