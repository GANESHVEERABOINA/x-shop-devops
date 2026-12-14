import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/mongodb.js';
import connectCloudinary from './config/cloudinary.js';
import { createApp } from './app.js';

const REQUIRED_BOOT_ENV = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];

const validateStartupConfig = () => {
  const missing = REQUIRED_BOOT_ENV.filter(
    (key) => typeof process.env[key] !== 'string' || !process.env[key].trim()
  );
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }
};

const app = createApp();
const port = Number(process.env.PORT) || 4000;

let httpServer = null;
let shuttingDown = false;

const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}, starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  const closeDbAndExit = async () => {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      process.exit(0);
    } catch {
      process.exit(1);
    }
  };

  if (httpServer) {
    httpServer.close(() => {
      closeDbAndExit();
    });
  } else {
    closeDbAndExit();
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

const start = async () => {
  try {
    validateStartupConfig();
    await connectDB();
    await connectCloudinary();
    httpServer = app.listen(port, '0.0.0.0', () => {
      console.log(`Server started on PORT: ${port}`);
    });
  } catch (error) {
    console.error('Backend startup failed:', error?.message || 'Unexpected error');
    process.exit(1);
  }
};

start();
