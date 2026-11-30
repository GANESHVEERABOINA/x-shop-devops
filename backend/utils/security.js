import { getAllowedOrigins, getPublicAppUrl } from '../config/env.js';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const isPlainString = (val) => typeof val === 'string' && val.trim().length > 0;

export const cleanString = (val) => (typeof val === 'string' ? val.trim() : '');

export const isSafeKey = (key) => typeof key === 'string' && key.length > 0 && !FORBIDDEN_KEYS.has(key);

export const isValidObjectId = (id) => typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);

export const extractRequestToken = (req) => {
  const headerToken = req.headers?.token;
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const auth = req.headers?.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer) return bearer;
  }
  return '';
};

export const constantTimeEquals = (left, right) => {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const leftDigest = crypto.createHash('sha256').update(left).digest();
  const rightDigest = crypto.createHash('sha256').update(right).digest();
  return crypto.timingSafeEqual(leftDigest, rightDigest);
};

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

export const signAuthToken = (payload, expiresIn = '7d') =>
  jwt.sign(payload, getJwtSecret(), { expiresIn });

export const parseAllowedOrigins = getAllowedOrigins;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const getRequestHost = (req) => {
  const forwardedHost = cleanString(req?.headers?.['x-forwarded-host']).split(',')[0].trim();
  return forwardedHost || cleanString(req?.headers?.host);
};

const getRequestHostname = (reqHost) => {
  if (!reqHost) return '';
  try {
    return new URL(`http://${reqHost}`).hostname.toLowerCase();
  } catch {
    return reqHost.split(':')[0].toLowerCase();
  }
};

export const isOriginPermitted = (rawOrigin, req) => {
  const cleanOrigin = cleanString(rawOrigin).replace(/\/+$/, '');
  if (!cleanOrigin) return false;

  const configured = parseAllowedOrigins();
  if (configured.length > 0) {
    return configured.includes(cleanOrigin);
  }

  const reqHost = getRequestHost(req);
  const reqHostname = getRequestHostname(reqHost);

  try {
    const parsed = new URL(cleanOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    if (reqHost && parsed.host === reqHost) {
      return true;
    }
    const originHostname = parsed.hostname.toLowerCase();
    // Allow same-hostname cross-port origins (e.g. Docker :8000/:8001 -> :4000 or VM IP)
    // and loopback hosts even when NODE_ENV=production inside container images.
    if (reqHostname && originHostname === reqHostname) {
      return true;
    }
    if (LOOPBACK_HOSTS.has(originHostname)) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
};

export const resolveSafeRedirectOrigin = () => {
  const origin = getPublicAppUrl();
  if (!origin) throw new Error('PUBLIC_APP_URL is required for payment redirects');
  return origin;
};

export const sanitizeAddress = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const fields = [
    'firstName',
    'lastName',
    'email',
    'street',
    'city',
    'state',
    'zipcode',
    'country',
    'phone',
  ];
  const out = {};
  for (const field of fields) {
    if (raw[field] !== undefined && raw[field] !== null) {
      out[field] = String(raw[field]).trim().slice(0, 200);
    }
  }
  if (!out.street || !out.city || !out.phone) return null;
  return out;
};
