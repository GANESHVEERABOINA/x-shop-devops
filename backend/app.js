import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import userRouter from './routes/userRoute.js';
import productRouter from './routes/productRoute.js';
import cartRouter from './routes/cartRoute.js';
import orderRouter from './routes/orderRoute.js';
import adminRouter from './routes/adminRoute.js';
import couponRouter from './routes/couponRoute.js';
import { cleanString, parseAllowedOrigins } from './utils/security.js';

const isOriginPermitted = (req) => {
  const origin = cleanString(req.headers?.origin);
  if (!origin) return false;

  const cleanOrigin = origin.replace(/\/+$/, '');
  const configured = parseAllowedOrigins();
  if (configured.length > 0) {
    return configured.includes(cleanOrigin);
  }

  // Fallback when FRONTEND_URL is omitted: allow exact same-host requests (shared ingress/proxy)
  // and local development ports in non-production environments, avoiding credentialed wildcard '*'.
  const forwardedHost = cleanString(req.headers?.['x-forwarded-host']).split(',')[0].trim();
  const reqHost = forwardedHost || cleanString(req.headers?.host);
  try {
    const parsed = new URL(cleanOrigin);
    if (reqHost && parsed.host === reqHost) {
      return true;
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
};

export const createApp = ({
  checkDatabaseReady = () => mongoose.connection.readyState === 1,
  enableRateLimit = true,
} = {}) => {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use(
    cors((req, callback) => {
      const allowed = isOriginPermitted(req);
      callback(null, allowed ? { origin: true, credentials: true } : { origin: false });
    })
  );

  if (enableRateLimit) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 25,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
    });
    const couponLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 40,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many coupon checks. Please try again later.' },
    });

    app.use('/api/user/login', authLimiter);
    app.use('/api/user/register', authLimiter);
    app.use('/api/user/admin', authLimiter);
    app.use('/api/coupon/validate', couponLimiter);
  }

  app.use('/api/user', userRouter);
  app.use('/api/product', productRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/order', orderRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/coupon', couponRouter);

  app.get('/', (_req, res) => {
    res.send('API Working');
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/readyz', (_req, res) => {
    const ready = Boolean(checkDatabaseReady());
    res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not-ready' });
  });

  // Centralized error boundary handling Multer limits, JSON parse errors, and unexpected failures
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ success: false, message: 'Malformed JSON payload' });
    }
    if (err?.name === 'MulterError') {
      return res.status(400).json({ success: false, message: 'Uploaded file exceeds allowed limits' });
    }
    if (err?.statusCode === 400) {
      return res.status(400).json({ success: false, message: err.message || 'Invalid request' });
    }
    return res.status(500).json({ success: false, message: 'Internal server error' });
  });

  return app;
};
