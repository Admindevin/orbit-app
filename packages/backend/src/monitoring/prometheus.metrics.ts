import client from 'prom-client';
import { Request, Response } from 'express';
import { logger } from '../logger/logger';

export class PrometheusMetrics {
  private static instance: PrometheusMetrics;
  private register: client.Registry;
  private collectDefaultMetrics: boolean;

  private constructor() {
    this.register = new client.Registry();
    this.collectDefaultMetrics = process.env.COLLECT_DEFAULT_METRICS === 'true';
    
    this.register.setDefaultLabels({
      app: 'orbit-app',
      environment: process.env.NODE_ENV || 'development'
    });

    if (this.collectDefaultMetrics) {
      client.collectDefaultMetrics({ register: this.register });
    }

    this.initializeCustomMetrics();
  }

  public static getInstance(): PrometheusMetrics {
    if (!PrometheusMetrics.instance) {
      PrometheusMetrics.instance = new PrometheusMetrics();
    }
    return PrometheusMetrics.instance;
  }

  private initializeCustomMetrics(): void {
    // HTTP request metrics
    this.httpRequestDuration = new client.Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.1, 0.5, 1, 2, 5, 10]
    });

    this.httpRequestTotal = new client.Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code']
    });

    this.httpRequestErrors = new client.Counter({
      name: 'http_request_errors_total',
      help: 'Total number of HTTP request errors',
      labelNames: ['method', 'route', 'status_code']
    });

    // Database metrics
    this.dbQueryDuration = new client.Histogram({
      name: 'db_query_duration_seconds',
      help: 'Duration of database queries in seconds',
      labelNames: ['operation', 'collection'],
      buckets: [0.01, 0.05, 0.1, 0.5, 1, 2]
    });

    this.dbQueryTotal = new client.Counter({
      name: 'db_queries_total',
      help: 'Total number of database queries',
      labelNames: ['operation', 'collection']
    });

    this.dbQueryErrors = new client.Counter({
      name: 'db_query_errors_total',
      help: 'Total number of database query errors',
      labelNames: ['operation', 'collection']
    });

    // Cache metrics
    this.cacheHits = new client.Counter({
      name: 'cache_hits_total',
      help: 'Total number of cache hits',
      labelNames: ['cache_name']
    });

    this.cacheMisses = new client.Counter({
      name: 'cache_misses_total',
      help: 'Total number of cache misses',
      labelNames: ['cache_name']
    });

    this.cacheDuration = new client.Histogram({
      name: 'cache_operation_duration_seconds',
      help: 'Duration of cache operations in seconds',
      labelNames: ['operation', 'cache_name'],
      buckets: [0.001, 0.005, 0.01, 0.05, 0.1]
    });

    // Business metrics
    this.userRegistrations = new client.Counter({
      name: 'user_registrations_total',
      help: 'Total number of user registrations',
      labelNames: ['source']
    });

    this.userLogins = new client.Counter({
      name: 'user_logins_total',
      help: 'Total number of user logins',
      labelNames: ['method']
    });

    this.postCreations = new client.Counter({
      name: 'post_creations_total',
      help: 'Total number of posts created'
    });

    this.commentCreations = new client.Counter({
      name: 'comment_creations_total',
      help: 'Total number of comments created'
    });

    // System metrics
    this.memoryUsage = new client.Gauge({
      name: 'process_memory_usage_bytes',
      help: 'Memory usage of the process in bytes',
      labelNames: ['type']
    });

    this.cpuUsage = new client.Gauge({
      name: 'process_cpu_usage_percent',
      help: 'CPU usage of the process in percent'
    });

    this.eventLoopLag = new client.Gauge({
      name: 'event_loop_lag_seconds',
      help: 'Event loop lag in seconds'
    });

    // Register all metrics
    this.register.registerMetric(this.httpRequestDuration);
    this.register.registerMetric(this.httpRequestTotal);
    this.register.registerMetric(this.httpRequestErrors);
    this.register.registerMetric(this.dbQueryDuration);
    this.register.registerMetric(this.dbQueryTotal);
    this.register.registerMetric(this.dbQueryErrors);
    this.register.registerMetric(this.cacheHits);
    this.register.registerMetric(this.cacheMisses);
    this.register.registerMetric(this.cacheDuration);
    this.register.registerMetric(this.userRegistrations);
    this.register.registerMetric(this.userLogins);
    this.register.registerMetric(this.postCreations);
    this.register.registerMetric(this.commentCreations);
    this.register.registerMetric(this.memoryUsage);
    this.register.registerMetric(this.cpuUsage);
    this.register.registerMetric(this.eventLoopLag);
  }

  // HTTP metrics
  public httpRequestDuration: client.Histogram;
  public httpRequestTotal: client.Counter;
  public httpRequestErrors: client.Counter;

  // Database metrics
  public dbQueryDuration: client.Histogram;
  public dbQueryTotal: client.Counter;
  public dbQueryErrors: client.Counter;

  // Cache metrics
  public cacheHits: client.Counter;
  public cacheMisses: client.Counter;
  public cacheDuration: client.Histogram;

  // Business metrics
  public userRegistrations: client.Counter;
  public userLogins: client.Counter;
  public postCreations: client.Counter;
  public commentCreations: client.Counter;

  // System metrics
  public memoryUsage: client.Gauge;
  public cpuUsage: client.Gauge;
  public eventLoopLag: client.Gauge;

  // Middleware to track HTTP requests
  public requestMiddleware() {
    return (req: Request, res: Response, next: Function) => {
      const start = Date.now();
      const route = req.route?.path || req.originalUrl;

      res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        const statusCode = res.statusCode;

        this.httpRequestDuration
          .labels(req.method, route, statusCode.toString())
          .observe(duration);

        this.httpRequestTotal
          .labels(req.method, route, statusCode.toString())
          .inc();

        if (statusCode >= 400) {
          this.httpRequestErrors
            .labels(req.method, route, statusCode.toString())
            .inc();
        }
      });

      next();
    };
  }

  // Metrics endpoint handler
  public async metricsHandler(req: Request, res: Response): Promise<void> {
    try {
      res.set('Content-Type', this.register.contentType);
      const metrics = await this.register.metrics();
      res.send(metrics);
    } catch (error) {
      logger.error('Failed to generate metrics', error);
      res.status(500).send('Error generating metrics');
    }
  }

  // Health check endpoint
  public healthCheckHandler(req: Request, res: Response): void {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.env.npm_package_version || 'unknown'
    });
  }

  // Update system metrics
  public updateSystemMetrics(): void {
    // Memory usage
    const memory = process.memoryUsage();
    this.memoryUsage.labels('rss').set(memory.rss);
    this.memoryUsage.labels('heap_total').set(memory.heapTotal);
    this.memoryUsage.labels('heap_used').set(memory.heapUsed);
    this.memoryUsage.labels('external').set(memory.external);

    // CPU usage (simplified)
    const startUsage = process.cpuUsage();
    setTimeout(() => {
      const endUsage = process.cpuUsage(startUsage);
      const totalUsage = (endUsage.user + endUsage.system) / 1000000; // Convert to milliseconds
      this.cpuUsage.set(totalUsage);
    }, 1000);
  }

  // Start periodic metrics collection
  public startMetricsCollection(): void {
    // Update system metrics every 5 seconds
    setInterval(() => {
      this.updateSystemMetrics();
    }, 5000);

    // Collect event loop lag
    setInterval(() => {
      const start = process.hrtime();
      setTimeout(() => {
        const delta = process.hrtime(start);
        const lag = delta[0] * 1000 + delta[1] / 1000000; // Convert to milliseconds
        this.eventLoopLag.set(lag / 1000); // Convert to seconds
      }, 0);
    }, 1000);

    logger.info('Prometheus metrics collection started');
  }

  // Get metrics registry
  public getRegistry(): client.Registry {
    return this.register;
  }

  // Reset all metrics (for testing)
  public reset(): void {
    this.register.resetMetrics();
    if (this.collectDefaultMetrics) {
      client.collectDefaultMetrics({ register: this.register });
    }
  }
}

// Singleton instance
export const prometheusMetrics = PrometheusMetrics.getInstance();

// Default export
export default prometheusMetrics;