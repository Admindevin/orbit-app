import { Request, Response, NextFunction } from 'express';
import { createPubSubClient, PUBSUB_TOPICS } from '../config/pubsub.config';

const pubsub = createPubSubClient();

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    };

    console.log('HTTP Request:', logData);

    // Publish to Pub/Sub for analytics
    pubsub.topic(PUBSUB_TOPICS.ACCESS_LOGS).publishMessage({
      data: Buffer.from(JSON.stringify(logData)),
      attributes: {
        event_type: 'ACCESS_LOG',
        method: req.method,
        status_code: res.statusCode.toString(),
        duration: duration.toString()
      }
    });
  });

  next();
};

export const responseLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const originalSend = res.send;

  res.send = function (body: any): Response {
    if (res.statusCode >= 400) {
      console.log('Error Response:', {
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        responseBody: typeof body === 'string' ? body.substring(0, 500) : body,
        timestamp: new Date().toISOString()
      });
    }

    return originalSend.call(this, body);
  };

  next();
};

export const performanceLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = process.hrtime();

  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const duration = seconds * 1000 + nanoseconds / 1000000;

    if (duration > 1000) {
      console.warn('Slow Request:', {
        method: req.method,
        url: req.originalUrl,
        duration: `${duration.toFixed(2)}ms`,
        timestamp: new Date().toISOString()
      });

      pubsub.topic(PUBSUB_TOPICS.PERFORMANCE_LOGS).publishMessage({
        data: Buffer.from(JSON.stringify({
          method: req.method,
          url: req.originalUrl,
          duration,
          threshold: 1000,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'SLOW_REQUEST',
          method: req.method,
          duration: duration.toString()
        }
      });
    }
  });

  next();
};

export const auditLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const originalSend = res.send;

  res.send = function (body: any): Response {
    if (req.method !== 'GET' && res.statusCode >= 200 && res.statusCode < 300) {
      const auditData = {
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        userId: (req as any).user?.userId,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString(),
        requestBody: req.method !== 'GET' ? req.body : undefined
      };

      console.log('Audit Log:', auditData);

      pubsub.topic(PUBSUB_TOPICS.AUDIT_LOGS).publishMessage({
        data: Buffer.from(JSON.stringify(auditData)),
        attributes: {
          event_type: 'AUDIT_LOG',
          method: req.method,
          user_id: (req as any).user?.userId || 'anonymous'
        }
      });
    }

    return originalSend.call(this, body);
  };

  next();
};