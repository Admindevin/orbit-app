import { PubSub, PubSubOptions } from '@google-cloud/pubsub';

export interface PubSubConfig {
  projectId: string;
  keyFilename?: string;
  credentials?: {
    client_email: string;
    private_key: string;
  };
  apiEndpoint?: string;
  maxRetries: number;
}

export const getPubSubConfig = (): PubSubConfig => ({
  projectId: process.env.GCP_PROJECT_ID || 'your-project-id',
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS || undefined,
  credentials: process.env.GCP_PUBSUB_CREDENTIALS 
    ? JSON.parse(process.env.GCP_PUBSUB_CREDENTIALS)
    : undefined,
  apiEndpoint: process.env.PUBSUB_EMULATOR_HOST || undefined,
  maxRetries: parseInt(process.env.PUBSUB_MAX_RETRIES || '5'),
});

export const createPubSubClient = (): PubSub => {
  const config = getPubSubConfig();
  const pubSubOptions: PubSubOptions = {
    projectId: config.projectId,
    maxRetries: config.maxRetries,
  };

  if (config.keyFilename) {
    pubSubOptions.keyFilename = config.keyFilename;
  } else if (config.credentials) {
    pubSubOptions.credentials = config.credentials;
  }

  if (config.apiEndpoint) {
    pubSubOptions.apiEndpoint = config.apiEndpoint;
  }

  return new PubSub(pubSubOptions);
};

// Pub/Sub topics for Orbit App
export const PUBSUB_TOPICS = {
  USER_EVENTS: 'user-events',
  POST_EVENTS: 'post-events',
  NOTIFICATION_EVENTS: 'notification-events',
  MESSAGE_EVENTS: 'message-events',
  ANALYTICS_EVENTS: 'analytics-events',
} as const;

// Pub/Sub subscriptions
export const PUBSUB_SUBSCRIPTIONS = {
  USER_EVENTS_PROCESSOR: 'user-events-processor',
  POST_EVENTS_PROCESSOR: 'post-events-processor',
  NOTIFICATION_DISPATCHER: 'notification-dispatcher',
  MESSAGE_PROCESSOR: 'message-processor',
  ANALYTICS_PROCESSOR: 'analytics-processor',
} as const;

// Message attributes
export const MESSAGE_ATTRIBUTES = {
  EVENT_TYPE: 'event_type',
  USER_ID: 'user_id',
  TIMESTAMP: 'timestamp',
  VERSION: 'version',
} as const;

// Message retention durations
export const MESSAGE_RETENTION = {
  USER_EVENTS: 7 * 24 * 60 * 60, // 7 days
  POST_EVENTS: 30 * 24 * 60 * 60, // 30 days
  NOTIFICATION_EVENTS: 24 * 60 * 60, // 1 day
  ANALYTICS_EVENTS: 90 * 24 * 60 * 60, // 90 days
} as const;

// Dead letter topics
export const DEAD_LETTER_TOPICS = {
  USER_EVENTS_DLQ: 'user-events-dlq',
  POST_EVENTS_DLQ: 'post-events-dlq',
  NOTIFICATION_EVENTS_DLQ: 'notification-events-dlq',
} as const;