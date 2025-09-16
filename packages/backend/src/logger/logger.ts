import winston from 'winston';
import { Logging } from '@google-cloud/logging';
import { getEnvironment } from '../config/env';
import { Request, Response } from 'express';

const env = getEnvironment();

export interface LogEntry {
  level: string;
  message: string;
  timestamp: string;
  service: string;
  environment: string;
  context?: Record<string, any>;
  error?: {
    message: string;
    stack?: string;
    code?: string;
  };
  request?: {
    id?: string;
    method: string;
    url: string;
    ip: string;
    userAgent?: string;
    userId?: string;
  };
  response?: {
    statusCode: number;
    responseTime: number;
  };
}

export class Logger {
  private static instance: Logger;
  private logger: winston.Logger;
  private cloudLogging: Logging | null = null;
  private serviceName: string = 'orbit-app';

  private constructor() {
    const transports: winston.transport[] = [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp(),
          winston.format.printf(({ timestamp, level, message, ...meta }) => {
            return `${timestamp} [${level}]: ${message} ${
              Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
            }`;
          })
        )
      })
    ];

    // File transport for production
    if (env.NODE_ENV === 'production') {
      transports.push(
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          )
        }),
        new winston.transports.File({
          filename: 'logs/combined.log',
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json()
          )
        })
      );
    }

    // Initialize Google Cloud Logging if enabled
    if (env.GCP_PROJECT_ID && env.GOOGLE_APPLICATION_CREDENTIALS) {
      try {
        this.cloudLogging = new Logging({
          projectId: env.GCP_PROJECT_ID,
          keyFilename: env.GOOGLE_APPLICATION_CREDENTIALS
        });
      } catch (error) {
        console.error('Failed to initialize Cloud Logging:', error);
      }
    }

    this.logger = winston.createLogger({
      level: env.LOG_LEVEL || 'info',
      defaultMeta: {
        service: this.serviceName,
        environment: env.NODE_ENV || 'development'
      },
      transports,
      exceptionHandlers: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/exceptions.log' })
      ],
      rejectionHandlers: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/rejections.log' })
      ]
    });
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private logToCloud(entry: LogEntry): void {
    if (!this.cloudLogging) return;

    const log = this.cloudLogging.log('orbit-app-logs');
    const metadata = {
      resource: { type: 'global' },
      severity: entry.level.toUpperCase(),
      labels: {
        service: this.serviceName,
        environment: env.NODE_ENV || 'development'
      }
    };

    const cloudEntry = log.entry(metadata, entry);
    log.write(cloudEntry).catch(error => {
      console.error('Failed to write to Cloud Logging:', error);
    });
  }

  public info(message: string, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context
    };

    this.logger.info(message, context);
    this.logToCloud(entry);
  }

  public error(message: string, error?: Error, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'error',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      error: error ? {
        message: error.message,
        stack: error.stack,
        code: (error as any).code
      } : undefined,
      context
    };

    this.logger.error(message, { error, ...context });
    this.logToCloud(entry);
  }

  public warn(message: string, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'warn',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context
    };

    this.logger.warn(message, context);
    this.logToCloud(entry);
  }

  public debug(message: string, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'debug',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context
    };

    this.logger.debug(message, context);
    this.logToCloud(entry);
  }

  public http(message: string, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'http',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context
    };

    this.logger.http(message, context);
    this.logToCloud(entry);
  }

  public audit(message: string, context?: Record<string, any>): void {
    const entry: LogEntry = {
      level: 'info',
      message: `AUDIT: ${message}`,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context: { audit: true, ...context }
    };

    this.logger.info(message, { audit: true, ...context });
    this.logToCloud(entry);
  }

  public request(
    message: string,
    req: Request,
    res: Response,
    responseTime: number,
    context?: Record<string, any>
  ): void {
    const entry: LogEntry = {
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      request: {
        id: (req as any).requestId,
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: (req as any).user?.userId
      },
      response: {
        statusCode: res.statusCode,
        responseTime
      },
      context
    };

    this.logger.info(message, {
      request: entry.request,
      response: entry.response,
      ...context
    });
    this.logToCloud(entry);
  }

  public performance(
    message: string,
    duration: number,
    operation: string,
    context?: Record<string, any>
  ): void {
    const entry: LogEntry = {
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context: {
        performance: true,
        duration,
        operation,
        ...context
      }
    };

    this.logger.info(message, {
      performance: true,
      duration,
      operation,
      ...context
    });
    this.logToCloud(entry);
  }

  public metric(
    name: string,
    value: number,
    labels: Record<string, string> = {},
    context?: Record<string, any>
  ): void {
    const entry: LogEntry = {
      level: 'info',
      message: `METRIC: ${name}=${value}`,
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      environment: env.NODE_ENV || 'development',
      context: {
        metric: true,
        name,
        value,
        labels,
        ...context
      }
    };

    this.logger.info(`Metric: ${name}=${value}`, {
      metric: true,
      name,
      value,
      labels,
      ...context
    });
    this.logToCloud(entry);
  }

  public async flush(): Promise<void> {
    return new Promise(resolve => {
      this.logger.on('finish', () => resolve());
      this.logger.end();
    });
  }

  public getStream(): any {
    return {
      write: (message: string) => {
        this.info(message.trim());
      }
    };
  }
}

// Singleton instance for easy access
export const logger = Logger.getInstance();

// Default export for convenience
export default logger;