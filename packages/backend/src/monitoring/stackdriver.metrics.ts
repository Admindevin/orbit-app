import { Monitoring } from '@google-cloud/monitoring';
import { getEnvironment } from '../config/env';
import { logger } from '../logger/logger';

const env = getEnvironment();

export interface StackdriverMetric {
  type: string;
  labels: Record<string, string>;
  value: number;
  timestamp: Date;
}

export class StackdriverMetrics {
  private static instance: StackdriverMetrics;
  private client: Monitoring | null = null;
  private projectId: string;
  private isInitialized: boolean = false;

  private constructor() {
    this.projectId = env.GCP_PROJECT_ID || '';

    if (this.projectId && env.GOOGLE_APPLICATION_CREDENTIALS) {
      try {
        this.client = new Monitoring({
          projectId: this.projectId,
          keyFilename: env.GOOGLE_APPLICATION_CREDENTIALS
        });
        this.isInitialized = true;
      } catch (error) {
        logger.error('Failed to initialize Stackdriver client', error);
      }
    }
  }

  public static getInstance(): StackdriverMetrics {
    if (!StackdriverMetrics.instance) {
      StackdriverMetrics.instance = new StackdriverMetrics();
    }
    return StackdriverMetrics.instance;
  }

  public isEnabled(): boolean {
    return this.isInitialized && this.client !== null;
  }

  public async writeTimeSeries(metric: StackdriverMetric): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }

    try {
      const timeSeriesData = {
        metric: {
          type: `custom.googleapis.com/${metric.type}`,
          labels: metric.labels
        },
        resource: {
          type: 'global',
          labels: {
            project_id: this.projectId
          }
        },
        points: [
          {
            interval: {
              endTime: {
                seconds: Math.floor(metric.timestamp.getTime() / 1000),
                nanos: (metric.timestamp.getTime() % 1000) * 1000000
              }
            },
            value: {
              doubleValue: metric.value
            }
          }
        ]
      };

      await this.client!.createTimeSeries({
        name: this.client!.projectPath(this.projectId),
        timeSeries: [timeSeriesData]
      });

      logger.debug('Stackdriver metric written successfully', { type: metric.type });

    } catch (error) {
      logger.error('Failed to write Stackdriver metric', error);
    }
  }

  public async writeBatchTimeSeries(metrics: StackdriverMetric[]): Promise<void> {
    if (!this.isEnabled() || metrics.length === 0) {
      return;
    }

    try {
      const timeSeries = metrics.map(metric => ({
        metric: {
          type: `custom.googleapis.com/${metric.type}`,
          labels: metric.labels
        },
        resource: {
          type: 'global',
          labels: {
            project_id: this.projectId
          }
        },
        points: [
          {
            interval: {
              endTime: {
                seconds: Math.floor(metric.timestamp.getTime() / 1000),
                nanos: (metric.timestamp.getTime() % 1000) * 1000000
              }
            },
            value: {
              doubleValue: metric.value
            }
          }
        ]
      }));

      await this.client!.createTimeSeries({
        name: this.client!.projectPath(this.projectId),
        timeSeries
      });

      logger.debug('Stackdriver batch metrics written successfully', { count: metrics.length });

    } catch (error) {
      logger.error('Failed to write batch Stackdriver metrics', error);
    }
  }

  // HTTP metrics
  public async recordHttpRequest(
    method: string,
    route: string,
    statusCode: number,
    duration: number,
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type: 'http/request_duration',
      labels: {
        method,
        route,
        status_code: statusCode.toString()
      },
      value: duration,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  // Database metrics
  public async recordDbQuery(
    operation: string,
    collection: string,
    duration: number,
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type: 'db/query_duration',
      labels: {
        operation,
        collection
      },
      value: duration,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  // Cache metrics
  public async recordCacheOperation(
    operation: string,
    cacheName: string,
    duration: number,
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type: 'cache/operation_duration',
      labels: {
        operation,
        cache_name: cacheName
      },
      value: duration,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  // Business metrics
  public async recordUserRegistration(
    source: string,
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type: 'user/registration',
      labels: { source },
      value: 1,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  public async recordUserLogin(
    method: string,
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type: 'user/login',
      labels: { method },
      value: 1,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  // System metrics
  public async recordSystemMetrics(): Promise<void> {
    const timestamp = new Date();
    const memoryUsage = process.memoryUsage();
    const cpuUsage = await this.getCpuUsage();

    const metrics: StackdriverMetric[] = [
      {
        type: 'system/memory_usage',
        labels: { type: 'rss' },
        value: memoryUsage.rss,
        timestamp
      },
      {
        type: 'system/memory_usage',
        labels: { type: 'heap_total' },
        value: memoryUsage.heapTotal,
        timestamp
      },
      {
        type: 'system/memory_usage',
        labels: { type: 'heap_used' },
        value: memoryUsage.heapUsed,
        timestamp
      },
      {
        type: 'system/cpu_usage',
        labels: {},
        value: cpuUsage,
        timestamp
      }
    ];

    await this.writeBatchTimeSeries(metrics);
  }

  private async getCpuUsage(): Promise<number> {
    // Simplified CPU usage calculation
    return new Promise(resolve => {
      const startUsage = process.cpuUsage();
      setTimeout(() => {
        const endUsage = process.cpuUsage(startUsage);
        const totalUsage = (endUsage.user + endUsage.system) / 1000000;
        resolve(totalUsage);
      }, 1000);
    });
  }

  // Custom metric recording
  public async recordCustomMetric(
    type: string,
    value: number,
    labels: Record<string, string> = {},
    timestamp: Date = new Date()
  ): Promise<void> {
    const metric: StackdriverMetric = {
      type,
      labels,
      value,
      timestamp
    };

    await this.writeTimeSeries(metric);
  }

  // Create alerting policy
  public async createAlertPolicy(
    name: string,
    condition: any,
    notificationChannels: string[]
  ): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }

    try {
      const policy = {
        displayName: name,
        conditions: [condition],
        combiner: 'OR',
        notificationChannels,
        enabled: true
      };

      await this.client!.createAlertPolicy({
        name: this.client!.projectPath(this.projectId),
        alertPolicy: policy
      });

      logger.info('Stackdriver alert policy created successfully', { name });

    } catch (error) {
      logger.error('Failed to create Stackdriver alert policy', error);
    }
  }

  // List metrics
  public async listMetrics(filter: string = ''): Promise<any[]> {
    if (!this.isEnabled()) {
      return [];
    }

    try {
      const [metrics] = await this.client!.listMetricDescriptors({
        name: this.client!.projectPath(this.projectId),
        filter
      });

      return metrics;

    } catch (error) {
      logger.error('Failed to list Stackdriver metrics', error);
      return [];
    }
  }

  // Get metric data
  public async getMetricData(
    metricType: string,
    startTime: Date,
    endTime: Date = new Date(),
    aggregation: any = { alignmentPeriod: { seconds: 60 } }
  ): Promise<any[]> {
    if (!this.isEnabled()) {
      return [];
    }

    try {
      const [timeSeries] = await this.client!.listTimeSeries({
        name: this.client!.projectPath(this.projectId),
        filter: `metric.type="${metricType}"`,
        interval: {
          startTime: {
            seconds: Math.floor(startTime.getTime() / 1000)
          },
          endTime: {
            seconds: Math.floor(endTime.getTime() / 1000)
          }
        },
        aggregation
      });

      return timeSeries;

    } catch (error) {
      logger.error('Failed to get Stackdriver metric data', error);
      return [];
    }
  }

  // Start periodic metrics collection
  public startMetricsCollection(interval: number = 60000): void {
    if (!this.isEnabled()) {
      return;
    }

    setInterval(async () => {
      try {
        await this.recordSystemMetrics();
        logger.debug('Stackdriver system metrics recorded');
      } catch (error) {
        logger.error('Failed to record system metrics', error);
      }
    }, interval);

    logger.info('Stackdriver metrics collection started');
  }
}

// Singleton instance
export const stackdriverMetrics = StackdriverMetrics.getInstance();

// Default export
export default stackdriverMetrics;