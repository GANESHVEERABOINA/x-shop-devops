// Runtime configuration only. Never log the values of credentials.
export const getPort = () => Number(process.env.PORT || 4000);
export const getDatabaseName = () => process.env.MONGODB_DB_NAME?.trim() || 'xshop';
export const getPublicAppUrl = () => process.env.PUBLIC_APP_URL?.trim().replace(/\/+$/, '') || '';
export const getAllowedOrigins = () => (process.env.CORS_ALLOWED_ORIGINS ?? process.env.FRONTEND_URL ?? '')
  .split(',').map((value) => value.trim().replace(/\/+$/, '')).filter(Boolean);

const isHttpOrigin = (value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
};

export const validateStartupConfig = () => {
  const required = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length) throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  const port = getPort();
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  if (getAllowedOrigins().some((origin) => !isHttpOrigin(origin))) throw new Error('Invalid CORS_ALLOWED_ORIGINS');
  const publicUrl = getPublicAppUrl();
  if (publicUrl && !isHttpOrigin(publicUrl)) throw new Error('Invalid PUBLIC_APP_URL');
  if (process.env.STRIPE_SECRET_KEY?.trim() && !publicUrl) throw new Error('PUBLIC_APP_URL is required when Stripe is configured');
  for (const keys of [['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'], ['CLOUDINARY_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_SECRET_KEY']]) {
    const configured = keys.filter((key) => process.env[key]?.trim());
    if (configured.length && configured.length !== keys.length) throw new Error(`Incomplete integration configuration: ${keys.join(', ')}`);
  }
};

export const getPublicConfig = () => ({
  supportEmail: process.env.SUPPORT_EMAIL?.trim() || 'support@xshop.com',
  supportPhone: process.env.SUPPORT_PHONE?.trim() || '+91 (40) 555-0132',
  supportPhoneHref: process.env.SUPPORT_PHONE_HREF?.trim() || 'tel:+91405550132',
});
