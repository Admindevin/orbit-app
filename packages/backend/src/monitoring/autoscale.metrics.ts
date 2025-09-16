import client from 'prom-client';
import { logger } from '../logger/logger';
import { prometheusMetrics } from './prometheus.metrics';

export interface AutoscaleMetric {
  name: string;
  value: number;
  threshold: number;
  timestamp: Date;
}

export class AutoscaleMetrics {
  private static instance: AutoscaleMetrics;
  private metrics: Map<string, AutoscaleMetric> = new Map();
  private readonly updateInterval: number = 15000; // 15 seconds

  // Custom metrics for autoscaling
  private requestRate: client.Gauge;
  private errorRate: client.Gauge;
  private responseTime: client.Gauge;
  private connectionCount: client.Gauge;
  private memoryUsage: client.Gauge;
  private cpuUsage: client.Gauge;

  private constructor() {
    this.initializeMetrics();
    this.startMonitoring();
  }

  public static getInstance(): AutoscaleMetrics {
    if (!AutoscaleMetrics.instance) {
      AutoscaleMetrics.instance = new AutoscaleMetrics();
    }
    return AutoscaleMetrics.instance;
  }

  private initializeMetrics(): void {
    const register = prometheusMetrics.getRegistry();

    this.requestRate = new client.Gauge({
      name: 'autoscale_request_rate',
      help: 'Request rate per second for autoscaling',
      labelNames: ['service']
    });

    this.errorRate = new client.Gauge({
      name: 'autoscale_error_rate',
      help: 'Error rate percentage for autoscaling',
      labelNames: ['service']
    });

    this.responseTime = new client.Gauge({
      name: 'autoscale_response_time_p95',
      help: '95th percentile response time in milliseconds',
      labelNames: ['service']
    });

    this.connectionCount = new client.Gauge({
      name: 'autoscale_connection_count',
      help: 'Number of active connections',
      labelNames: ['service']
    });

    this.memoryUsage = new client.Gauge({
      name: 'autoscale_memory_usage_percent',
      help: 'Memory usage percentage for autoscaling'
    });

    this.cpuUsage = new client.Gauge({
      name: 'autoscale_cpu_usage_percent',
      help: 'CPU usage percentage for autoscaling'
    });

    register.registerMetric(this.requestRate);
    register.registerMetric(this.errorRate);
    register.registerMetric(this.responseTime);
    register.registerMetric(this.connectionCount);
    register.registerMetric(this.memoryUsage);
    register.registerMetric(this.cpuUsage);
  }

  private startMonitoring(): void {
    setInterval(() => {
      this.updateAutoscaleMetrics();
    }, this.updateInterval);

    logger.info('Autoscale metrics monitoring started');
  }

  private async updateAutoscaleMetrics(): Promise<void> {
    try {
      // Calculate request rate (requests per second)
      const requestRate = await this.calculateRequestRate();
      this.requestRate.set({ service: 'api' }, requestRate);

      // Calculate error rate (percentage)
      const errorRate = await this.calculateErrorRate();
      this.errorRate.set({ service: 'api' }, errorRate);

      // Get response time (p95)
      const responseTime = await this.calculateResponseTime();
      this.responseTime.set({ service: 'api' }, responseTime);

      // Get connection count (simulated)
      const connectionCount = this.getConnectionCount();
      this.connectionCount.set({ service: 'api' }, connectionCount);

      // Get system metrics
      const memoryUsage = this.getMemoryUsage();
      this.memoryUsage.set(memoryUsage);

      const cpuUsage = this.getCpuUsage();
      this.cpuUsage.set(cpuUsage);

      logger.debug('Autoscale metrics updated', {
        requestRate,
        errorRate,
        responseTime,
        connectionCount,
        memoryUsage,
        cpuUsage
      });

    } catch (error) {
      logger.error('Failed to update autoscale metrics', error);
    }
  }

  private async calculateRequestRate(): Promise<number> {
    // This would typically query your metrics database
    // For now, we'll use a simple calculation based on prometheus metrics
    const metrics = await prometheusMetrics.getRegistry().metrics();
    const lines = metrics.split('\n');
    
    const httpRequests = lines.find(line => 
      line.startsWith('http_requests_total') && !line.startsWith('#')
    );
    
    if (httpRequests) {
      const match = httpRequests.match(/\s(\d+)$/);
      if (match) {
        return parseInt(match[1]) / 60; // Requests per minute (simplified)
      }
    }
    
    return 0;
  }

  private async calculateErrorRate(): Promise<number> {
    const metrics = await prometheusMetrics.getRegistry().metrics();
    const lines = metrics.split('\n');
    
    const totalRequests = lines.find(line => 
      line.startsWith('http_requests_total') && !line.startsWith('#')
    );
    
    const errorRequests = lines.find(line => 
      line.startsWith('http_request_errors_total') && !line.startsWith('#')
    );
    
    if (totalRequests && errorRequests) {
      const totalMatch = totalRequests.match(/\s(\d+)$/);
      const errorMatch = errorRequests.match(/\s(\d+)$/);
      
      if (totalMatch && errorMatch) {
        const total = parseInt(totalMatch[1]);
        const errors = parseInt(errorMatch[1]);
        return total > 0 ? (errors / total) * 100 : 0;
      }
    }
    
    return 0;
  }

  private async calculateResponseTime(): Promise<number> {
    // This would typically calculate p95 from histogram metrics
    // For now, return a simulated value
    return Math.random() * 1000; // 0-1000ms
  }

  private getConnectionCount(): number {
    // This would typically count active connections from your server
    // For now, return a simulated value
    return Math.floor(Math.random() * 1000);
  }

  private getMemoryUsage(): number {
    const memory = process.memoryUsage();
    return (memory.heapUsed / memory.heapTotal) * 100;
  }

  private getCpuUsage(): number {
    // Simplified CPU usage calculation
    return Math.random() * 100;
  }

  public getScalingRecommendation(): {
    action: 'scale_up' | 'scale_down' | 'maintain';
    reason: string;
    metrics: Record<string, number>;
  } {
    const metrics = {
      requestRate: this.requestRate.values()[0]?.value || 0,
      errorRate: this.errorRate.values()[0]?.value || 0,
      responseTime: this.responseTime.values()[0]?.value || 0,
      memoryUsage: this.memoryUsage.values()[0]?.value || 0,
      cpuUsage: this.cpuUsage.values()[0]?.value || 0
    };

    // Simple scaling logic
    if (metrics.cpuUsage > 80 || metrics.memoryUsage > 80 || metrics.requestRate > 1000) {
      return {
        action: 'scale_up',
        reason: 'High resource usage or request rate',
        metrics
      };
    } else if (metrics.cpuUsage < 20 && metrics.memoryUsage < 20 && metrics.requestRate < 100) {
      return {
        action: 'scale_down',
        reason: 'Low resource usage and request rate',
        metrics
      };
    } else {
      return {
        action: 'maintain',
        reason: 'Resources within acceptable range',
        metrics
      };
    }
  }

  public addCustomMetric(metric: AutoscaleMetric): void {
    this.metrics.set(metric.name, metric);
  }

  public getCustomMetric(name: string): AutoscaleMetric | undefined {
    return this.metrics.get(name);
  }

  public getAllMetrics(): AutoscaleMetric[] {
    return Array.from(this.metrics.values());
  }

  public generateHPAConfig(): any {
    return {
      apiVersion: 'autoscaling/v2',
      kind: 'HorizontalPodAutoscaler',
      metadata: {
        name: 'orbit-app-hpa'
      },
      spec: {
        scaleTargetRef: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          name: 'orbit-app'
        },
        minReplicas: 2,
        maxReplicas: 10,
        metrics: [
          {
            type: 'Resource',
            resource: {
              name: 'cpu',
              target: {
                type: 'Utilization',
                averageUtilization: 70
              }
            }
          },
          {
            type: 'Resource',
            resource: {
              name: 'memory',
              target: {
                type: 'Utilization',
                averageUtilization: 70
              }
            }
          },
          {
            type: 'Pods',
            pods: {
              metric: {
                name: 'autoscale_request_rate'
              },
              target: {
                type: 'AverageValue',
                averageValue: '500' // 500 requests per second
              }
            }
          }
        ]
      }
    };
  }
}

// Singleton instance
export const autoscaleMetrics = AutoscaleMetrics.getInstance();

// Default export
export default autoscaleMetrics;