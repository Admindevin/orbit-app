import { Request, Response, NextFunction } from 'express';
import { RateLimiterCluster, RateLimiterMemory } from 'rate-limiter-flexible';
import cluster from 'cluster';

let rateLimiter: RateLimiterCluster | RateLimiterMemory;

if (cluster.isPrimary) {
  rateLimiter = new RateLimiterCluster({
    keyGenerator: (req: Request) => req.ip || '',
    points: 1000,
    duration: 15 * 60,
  });
} else {
  rateLimiter = new RateLimiterMemory({
    keyGenerator: (req: Request) => req.ip || '',
    points: 1000,
    duration: 15 * 60,
  });
}

export const clusterRateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await rateLimiter.consume(req.ip || '');
    next();
  } catch (error) {
    res.status(429).json({
      success: false,
      error: 'Too many requests, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED'
    });
  }
};

export const clusterAuthRateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const key = `auth:${req.ip}:${req.body.email || req.body.username}`;
    await rateLimiter.consume(key);
    next();
  } catch (error) {
    res.status(429).json({
      success: false,
      error: 'Too many login attempts, please try again later.',
      code: 'LOGIN_RATE_LIMIT_EXCEEDED'
    });
  }
};

export const getUserRateLimiter = (userId: string) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const key = `user:${userId}`;
      await rateLimiter.consume(key);
      next();
    } catch (error) {
      res.status(429).json({
        success: false,
        error: 'Too many requests, please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    }
  };
};