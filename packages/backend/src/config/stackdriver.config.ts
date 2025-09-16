import { MonitoringServiceClient } from '@google-cloud/monitoring';
import { Logging } from '@google-cloud/logging';
import { TraceServiceClient } from '@google-cloud/trace';

export interface StackdriverConfig {
  projectId: string;
  keyFilename?: string;
  credentials?: any;
  logName: string;
  metricPrefix: string;
  sampleRate: number;
}

export const getStackdriverConfig = (): StackdriverConfig => ({
  projectId: process.env.GCP_PROJECT_ID || 'your-project-id',
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS || undefined,
  credentials: process.env.GCP_MONITORING_CREDENTIALS 
    ? JSON.parse(process.env.GCP_MONITORING_CREDENTIALS)
    : undefined,
  logName: process.env.STACKDRIVER_LOG_NAME || 'orbit-app-logs',
  metricPrefix: process.env.STACKDRIVER_METRIC_PREFIX || 'custom.googleapis.com/orbit',
  sampleRate: parseFloat(process.env.TRACE_SAMPLE_RATE || '0.1'),
});

export const createMonitoringClient = (): MonitoringServiceClient => {
  const config = getStackdriverConfig();
  const clientOptions: any = {
    projectId: config.projectId,
  };

  if (config.keyFilename) {
    clientOptions.keyFilename = config.keyFilename;
  } else if (config.credentials) {
    clientOptions.credentials = config.credentials;
  }

  return new MonitoringServiceClient(clientOptions);
};

export const createLoggingClient = (): Logging => {
  const config = getStackdriverConfig();
  const clientOptions: any = {
    projectId: config.projectId,
  };

  if (config.keyFilename) {
    clientOptions.keyFilename = config.keyFilename;
  } else if (config.credentials) {
    clientOptions.credentials = config.credentials;
  }

  return new Logging(clientOptions);
};

export const createTraceClient = (): TraceServiceClient => {
  const config = getStackdriverConfig();
  const clientOptions: any = {
    projectId: config.projectId,
  };

  if (config.keyFilename) {
    clientOptions.keyFilename = config.keyFilename;
  } else if (config.credentials) {
    clientOptions.credentials = config.credentials;
  }

  return new TraceServiceClient(clientOptions);
};

// Custom metrics for Orbit App
export const CUSTOM_METRICS = {
  USER_SIGNUPS: 'user_signups',
  POST_CREATIONS: 'post_creations',
  LIKES_COUNT: 'likes_count',
  COMMENTS_COUNT: 'comments_count',
  API_REQUESTS: 'api_requests',
  API_LATENCY: 'api_latency',
  CACHE_HITS: 'cache_hits',
  CACHE_MISSES: 'cache_misses',
} as const;

// Log severity levels
export const LOG_SEVERITY = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  NOTICE: 'NOTICE',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  CRITICAL: 'CRITICAL',
  ALERT: 'ALERT',
  EMERGENCY: 'EMERGENCY',
} as const;

// Metric descriptors
export interface MetricDescriptor {
  type: string;
  description: string;
  valueType: 'INT64' | 'DOUBLE' | 'STRING' | 'BOOL' | 'DISTRIBUTION';
  metricKind: 'GAUGE' | 'DELTA' | 'CUMULATIVE';
  labels?: Array<{
    key: string;
    valueType: 'STRING' | 'BOOL' | 'INT64';
    description: string;
  }>;
}

export const METRIC_DESCRIPTORS: MetricDescriptor[] = [
  {
    type: `${getStackdriverConfig().metricPrefix}/${CUSTOM_METRICS.USER_SIGNUPS}`,
    description: 'Count of user signups',
    valueType: 'INT64',
    metricKind: 'CUMULATIVE',
    labels: [
      {
        key: 'source',
        valueType: 'STRING',
        description: 'Signup source (web, mobile, etc.)',
      },
    ],
  },
  {
    type: `${getStackdriverConfig().metricPrefix}/${CUSTOM_METRICS.POST_CREATIONS}`,
    description: 'Count of post creations',
    valueType: 'INT64',
    metricKind: 'CUMULATIVE',
    labels: [
      {
        key: 'type',
        valueType: 'STRING',
        description: 'Post type (text, image, video)',
      },
    ],
  },
  {
    type: `${getStackdriverConfig().metricPrefix}/${CUSTOM_METRICS.API_LATENCY}`,
    description: 'API endpoint latency distribution',
    valueType: 'DISTRIBUTION',
    metricKind: 'GAUGE',
    labels: [
      {
        key: 'endpoint',
        valueType: 'STRING',
        description: 'API endpoint path',
      },
      {
        key: 'method',
        valueType: 'STRING',
        description: 'HTTP method',
      },
    ],
  },
];

// Error reporting configuration
export const ERROR_REPORTING_CONFIG = {
  serviceContext: {
    service: 'orbit-backend',
    version: process.env.npm_package_version || '1.0.0',
  },
  reportMode: 'production', // 'always', 'production', or 'never'
  logLevel: 'ERROR', // Minimum log level to report
} as const;

// Alerting policy thresholds
export const ALERT_THRESHOLDS = {
  API_ERROR_RATE: 0.05, // 5% error rate
  API_LATENCY_P95: 1000, // 1 second
  CPU_UTILIZATION: 0.8, // 80%
  MEMORY_UTILIZATION: 0.9, // 90%
} as const;