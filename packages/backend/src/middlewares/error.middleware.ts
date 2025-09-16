import { Request, Response, NextFunction } from 'express';
import { createPubSubClient, PUBSUB_TOPICS } from '../config/pubsub.config';

const pubsub = createPubSubClient();

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

const publishErrorToPubSub = async (error: AppError, req: Request): Promise<void> => {
  try {
    const errorData = {
      type: 'ERROR',
      name: error.name,
      message: error.message,
      stack: error.stack,
      statusCode: error.statusCode,
      code: error.code,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    };

    await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify(errorData)),
      attributes: {
        event_type: 'ERROR',
        error_type: error.name,
        status_code: error.statusCode?.toString() || '500',
        environment: process.env.NODE_ENV || 'development'
      }
    });
  } catch (pubSubError) {
    console.error('Failed to publish error to Pub/Sub:', pubSubError);
  }
};

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  publishErrorToPubSub(error, req);

  const statusCode = error.statusCode || 500;
  const response: any = {
    success: false,
    error: error.message || 'Internal Server Error'
  };

  if (error.code) {
    response.code = error.code;
  }

  if (error.details) {
    response.details = error.details;
  }

  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const error: AppError = new Error(`Not found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction): Promise<void> => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export const validationErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err: any) => ({
      field: err.path,
      message: err.message,
      value: err.value
    }));

    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors
    });
    return;
  }

  if (error.name === 'CastError') {
    res.status(400).json({
      success: false,
      error: 'Invalid ID format',
      details: { path: error.path, value: error.value }
    });
    return;
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    res.status(409).json({
      success: false,
      error: 'Duplicate field value',
      details: { field, value: error.keyValue[field] }
    });
    return;
  }

  next(error);
};

export const databaseErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (error.name === 'MongoError' || error.name === 'MongoServerError') {
    console.error('Database error:', error);

    res.status(503).json({
      success: false,
      error: 'Database operation failed',
      code: 'DATABASE_ERROR'
    });
    return;
  }

  next(error);
};

export const rateLimitErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (error.statusCode === 429) {
    res.status(429).json({
      success: false,
      error: 'Too many requests',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: error.retryAfter
    });
    return;
  }

  next(error);
};

export const timeoutHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const timeout = parseInt(process.env.REQUEST_TIMEOUT || '30000');

  res.setTimeout(timeout, () => {
    if (!res.headersSent) {
      const error: AppError = new Error('Request timeout');
      error.statusCode = 408;
      next(error);
    }
  });

  next();
};

export const gracefulShutdownHandler = (
  signal: string,
  server: any
): void => {
  console.log(`Received ${signal}. Starting graceful shutdown...`);

  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

export const unhandledRejectionHandler = (
  reason: any,
  promise: Promise<any>
): void => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  
  const error: AppError = new Error('Unhandled promise rejection');
  error.details = { reason, promise };
  
  publishErrorToPubSub(error, {} as Request);
};

export const uncaughtExceptionHandler = (error: Error): void => {
  console.error('Uncaught Exception:', error);
  
  const appError: AppError = error;
  appError.details = { type: 'uncaughtException' };
  
  publishErrorToPubSub(appError, {} as Request);
  
  process.exit(1);
};

export const createError = (
  message: string,
  statusCode: number = 500,
  code?: string,
  details?: any
): AppError => {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.details = details;
  return error;
};

export const throwError = (
  message: string,
  statusCode: number = 500,
  code?: string,
  details?: any
): never => {
  throw createError(message, statusCode, code, details);
};

export const ERROR_TYPES = {
  VALIDATION: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  CONFLICT: 'CONFLICT',
  DATABASE: 'DATABASE_ERROR',
  NETWORK: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT_ERROR',
  RATE_LIMIT: 'RATE_LIMIT_EXCEEDED'
} as const;