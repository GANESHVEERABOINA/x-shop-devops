import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPublicConfig, getAllowedOrigins, getDatabaseName, validateStartupConfig } from '../config/env.js';

test('runtime configuration is explicit and public values exclude credentials', () => {
  const saved = { ...process.env };
  try {
    for (const key of ['STRIPE_SECRET_KEY', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'CLOUDINARY_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_SECRET_KEY']) delete process.env[key];
    Object.assign(process.env, {
      MONGODB_URI: 'mongodb://example.invalid/test', JWT_SECRET: 'test-only',
      ADMIN_EMAIL: 'admin@example.invalid', ADMIN_PASSWORD: 'test-only',
      PUBLIC_APP_URL: 'https://shop.example.invalid', CORS_ALLOWED_ORIGINS: 'https://shop.example.invalid',
      MONGODB_DB_NAME: 'staging', SUPPORT_EMAIL: 'support@example.invalid', PORT: '4000',
    });
    assert.equal(getDatabaseName(), 'staging');
    assert.deepEqual(getAllowedOrigins(), ['https://shop.example.invalid']);
    assert.equal(getPublicConfig().supportEmail, 'support@example.invalid');
    assert.deepEqual(Object.keys(getPublicConfig()).sort(), ['supportEmail', 'supportPhone', 'supportPhoneHref']);
    validateStartupConfig();
    process.env.STRIPE_SECRET_KEY = 'test-only';
    delete process.env.PUBLIC_APP_URL;
    assert.throws(validateStartupConfig, /PUBLIC_APP_URL/);
    process.env.PUBLIC_APP_URL = 'https://shop.example.invalid';
    process.env.PORT = 'invalid';
    assert.throws(validateStartupConfig, /Invalid PORT/);
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
  }
});
