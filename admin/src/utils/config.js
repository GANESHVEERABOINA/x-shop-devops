import axios from 'axios';

const normalizeBackendUrl = (raw) => {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed === '/api' ? '' : trimmed;
};

const getFallbackBackendUrl = () => {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, port } = window.location;
  if (!hostname || port === '4000') return '';
  const cleanProto = protocol === 'https:' ? 'https:' : 'http:';
  return `${cleanProto}//${hostname}:4000`;
};

const configuredBackendUrl = normalizeBackendUrl(import.meta.env.VITE_BACKEND_URL);

// Automatically detects Ingress/proxy same-origin "/api" first, falling back to host:4000
// in standalone Docker / preview environments where Nginx serves static assets only.
export let backendUrl = configuredBackendUrl;
export const getBackendUrl = () => backendUrl;

let resolvedBackend = Boolean(configuredBackendUrl);
let inflightDiscovery = null;

const isValidJsonApi = (response) =>
  Boolean(response?.data && typeof response.data === 'object' && 'success' in response.data);

export const ensureBackendUrl = async () => {
  if (resolvedBackend) return backendUrl;
  if (inflightDiscovery) return inflightDiscovery;

  inflightDiscovery = (async () => {
    try {
      const sameOriginRes = await axios.get('/api/product/list', {
        timeout: 4000,
        validateStatus: (s) => s < 600,
      });
      if (isValidJsonApi(sameOriginRes)) {
        backendUrl = '';
        resolvedBackend = true;
        return backendUrl;
      }
    } catch {
      // Fall through to host:4000 probe when same-origin fails
    }

    const fallback = getFallbackBackendUrl();
    if (fallback) {
      try {
        const fallbackRes = await axios.get(`${fallback}/api/product/list`, {
          timeout: 4000,
          validateStatus: (s) => s < 600,
        });
        if (isValidJsonApi(fallbackRes)) {
          backendUrl = fallback;
          resolvedBackend = true;
          return backendUrl;
        }
      } catch {
        // Keep current backendUrl so later requests can retry discovery
      }
    }
    return backendUrl;
  })().finally(() => {
    inflightDiscovery = null;
  });

  return inflightDiscovery;
};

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
