import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { errorMiddleware } from './middlewares/error.middleware';
import { loggingMiddleware } from './middlewares/logging.middleware';
import { authMiddleware } from './middlewares/auth.middleware';
import { connectDB } from './config/db.config';
import { connectRedis } from './config/redis.config';
import { env } from './config/env';

// Import routes
import { authRoutes } from './modules/v1/auth/auth.routes';
import { postRoutes } from './modules/v1/posts/post.routes';
import { commentRoutes } from './modules/v1/comments/comment.routes';

export const createApp = async () => {
  const app = express();

  // Connect to databases
  await connectDB();
  await connectRedis();

  // Security middleware
  app.use(helmet());
  app.use(cors({
    origin: env.isProduction 
      ? ['https://yourdomain.com'] 
      : ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
  });
  app.use(limiter);

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Logging middleware
  app.use(loggingMiddleware);

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // API routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/posts', authMiddleware, postRoutes);
  app.use('/api/v1/comments', authMiddleware, commentRoutes);

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({ 
      success: false, 
      message: `Route ${req.originalUrl} not found` 
    });
  });

  // Error handling middleware (should be last)
  app.use(errorMiddleware);

  return app;
};