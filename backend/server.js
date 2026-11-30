import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/mongodb.js';
import connectCloudinary from './config/cloudinary.js';
import { createApp } from './app.js';

import { getPort, validateStartupConfig } from './config/env.js';

const app = createApp();
const port = getPort();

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
    try {
      validateStartupConfig();
    } catch (configError) {
      console.error('Invalid runtime configuration:', configError.message);
      process.exit(1);
      return;
    }
    await connectDB();
    await connectCloudinary();
    httpServer = app.listen(port, '0.0.0.0', () => {
      console.log(`Server started on PORT: ${port}`);
    });
  } catch (error) {
    // Avoid printing connection strings or credentials from dependency errors.
    console.error('Backend startup failed:', error?.name || 'Error');
    process.exit(1);
  }
};

start();
