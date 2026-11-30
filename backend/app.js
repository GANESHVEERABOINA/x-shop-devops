import express from 'express';
import { getPublicConfig } from './config/env.js';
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
import { cleanString, isOriginPermitted } from './utils/security.js';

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
      const allowed = isOriginPermitted(cleanString(req.headers?.origin), req);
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

  app.get('/api/config/public', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ success: true, config: getPublicConfig() });
  });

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
