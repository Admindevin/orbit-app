import { Kafka, Producer, ProducerRecord } from 'kafkajs';
import { PubSub } from '@google-cloud/pubsub';
import { getEnvironment } from '../config/env';
import { logger } from '../logger/logger';

const env = getEnvironment();

export interface EventMessage {
  type: string;
  payload: any;
  timestamp: Date;
  source: string;
  version: string;
  metadata?: Record<string, any>;
}

export interface EventOptions {
  partition?: number;
  key?: string;
  headers?: Record<string, string>;
  timestamp?: string;
}

export class EventProducer {
  private static instance: EventProducer;
  private kafka: Kafka;
  private producer: Producer;
  private pubsub: PubSub | null = null;
  private isInitialized: boolean = false;

  private constructor() {
    this.kafka = new Kafka({
      clientId: `orbit-app-producer-${process.env.NODE_ENV || 'development'}`,
      brokers: env.KAFKA_BROKERS?.split(',') || ['localhost:9092'],
      ssl: env.KAFKA_SSL === 'true',
      sasl: env.KAFKA_USERNAME ? {
        mechanism: 'plain',
        username: env.KAFKA_USERNAME,
        password: env.KAFKA_PASSWORD || ''
      } : undefined
    });

    this.producer = this.kafka.producer();

    // Initialize Google Pub/Sub if configured
    if (env.GCP_PROJECT_ID && env.GOOGLE_APPLICATION_CREDENTIALS) {
      try {
        this.pubsub = new PubSub({
          projectId: env.GCP_PROJECT_ID,
          keyFilename: env.GOOGLE_APPLICATION_CREDENTIALS
        });
      } catch (error) {
        logger.error('Failed to initialize Pub/Sub client', error);
      }
    }
  }

  public static getInstance(): EventProducer {
    if (!EventProducer.instance) {
      EventProducer.instance = new EventProducer();
    }
    return EventProducer.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      await this.producer.connect();
      this.isInitialized = true;
      logger.info('Event producer initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize event producer', error);
      throw error;
    }
  }

  public async produce(
    topic: string,
    message: EventMessage,
    options: EventOptions = {}
  ): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Event producer not initialized');
    }

    try {
      const kafkaMessage: ProducerRecord = {
        topic,
        messages: [
          {
            key: options.key || message.type,
            value: JSON.stringify(message),
            partition: options.partition,
            headers: options.headers,
            timestamp: options.timestamp
          }
        ]
      };

      await this.producer.send(kafkaMessage);
      
      logger.debug('Event produced to Kafka', {
        topic,
        type: message.type,
        key: options.key
      });

    } catch (error) {
      logger.error('Failed to produce event to Kafka', {
        topic,
        error: error.message,
        messageType: message.type
      });
      throw error;
    }
  }

  public async produceToPubSub(
    topic: string,
    message: EventMessage,
    attributes: Record<string, string> = {}
  ): Promise<string | null> {
    if (!this.pubsub) {
      logger.warn('Pub/Sub not configured, skipping message');
      return null;
    }

    try {
      const topicName = `projects/${env.GCP_PROJECT_ID}/topics/${topic}`;
      const messageBuffer = Buffer.from(JSON.stringify(message));
      
      const [messageId] = await this.pubsub
        .topic(topicName)
        .publishMessage({
          data: messageBuffer,
          attributes: {
            type: message.type,
            source: message.source,
            version: message.version,
            ...attributes
          }
        });

      logger.debug('Event produced to Pub/Sub', {
        topic,
        messageId,
        type: message.type
      });

      return messageId;

    } catch (error) {
      logger.error('Failed to produce event to Pub/Sub', {
        topic,
        error: error.message,
        messageType: message.type
      });
      throw error;
    }
  }

  public async produceToBoth(
    kafkaTopic: string,
    pubsubTopic: string,
    message: EventMessage,
    options: EventOptions = {},
    pubsubAttributes: Record<string, string> = {}
  ): Promise<void> {
    try {
      // Produce to Kafka
      await this.produce(kafkaTopic, message, options);
      
      // Produce to Pub/Sub
      await this.produceToPubSub(pubsubTopic, message, pubsubAttributes);

      logger.debug('Event produced to both Kafka and Pub/Sub', {
        kafkaTopic,
        pubsubTopic,
        type: message.type
      });

    } catch (error) {
      logger.error('Failed to produce event to both systems', {
        error: error.message,
        messageType: message.type
      });
      throw error;
    }
  }

  public async createTopic(topic: string, partitions: number = 3): Promise<void> {
    try {
      const admin = this.kafka.admin();
      await admin.connect();

      const topicConfig = {
        topic,
        numPartitions: partitions,
        replicationFactor: 1,
        configEntries: [
          { name: 'retention.ms', value: '604800000' }, // 7 days
          { name: 'cleanup.policy', value: 'delete' }
        ]
      };

      await admin.createTopics({
        topics: [topicConfig],
        waitForLeaders: true
      });

      await admin.disconnect();

      logger.info('Kafka topic created successfully', { topic, partitions });

    } catch (error) {
      logger.error('Failed to create Kafka topic', { topic, error: error.message });
      throw error;
    }
  }

  public async getTopicMetadata(topic: string): Promise<any> {
    try {
      const admin = this.kafka.admin();
      await admin.connect();

      const metadata = await admin.fetchTopicMetadata({ topics: [topic] });
      await admin.disconnect();

      return metadata;

    } catch (error) {
      logger.error('Failed to get topic metadata', { topic, error: error.message });
      throw error;
    }
  }

  public async healthCheck(): Promise<{
    kafka: boolean;
    pubsub: boolean;
  }> {
    const result = {
      kafka: false,
      pubsub: false
    };

    try {
      // Check Kafka connection
      await this.producer.send({
        topic: '__health_check',
        messages: [{ key: 'health', value: 'check' }]
      });
      result.kafka = true;
    } catch (error) {
      logger.warn('Kafka health check failed', { error: error.message });
    }

    try {
      // Check Pub/Sub connection
      if (this.pubsub) {
        const [topics] = await this.pubsub.getTopics();
        result.pubsub = Array.isArray(topics);
      } else {
        result.pubsub = true; // Not configured is considered healthy
      }
    } catch (error) {
      logger.warn('Pub/Sub health check failed', { error: error.message });
    }

    return result;
  }

  public async shutdown(): Promise<void> {
    if (this.isInitialized) {
      await this.producer.disconnect();
      this.isInitialized = false;
      logger.info('Event producer shutdown completed');
    }
  }

  // High-level event production methods
  public async produceUserEvent(
    eventType: string,
    userId: string,
    payload: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    const message: EventMessage = {
      type: eventType,
      payload,
      timestamp: new Date(),
      source: 'user-service',
      version: '1.0.0',
      metadata: {
        userId,
        ...metadata
      }
    };

    const key = userId; // Use userId as key for partitioning

    await this.produce('user-events', message, { key });
  }

  public async produceContentEvent(
    eventType: string,
    contentId: string,
    payload: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    const message: EventMessage = {
      type: eventType,
      payload,
      timestamp: new Date(),
      source: 'content-service',
      version: '1.0.0',
      metadata: {
        contentId,
        ...metadata
      }
    };

    const key = contentId;

    await this.produce('content-events', message, { key });
  }

  public async produceAnalyticsEvent(
    eventType: string,
    payload: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    const message: EventMessage = {
      type: eventType,
      payload,
      timestamp: new Date(),
      source: 'analytics-service',
      version: '1.0.0',
      metadata
    };

    await this.produceToBoth(
      'analytics-events',
      'analytics-events',
      message,
      {},
      { priority: 'high' }
    );
  }

  public async produceSystemEvent(
    eventType: string,
    payload: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    const message: EventMessage = {
      type: eventType,
      payload,
      timestamp: new Date(),
      source: 'system',
      version: '1.0.0',
      metadata
    };

    await this.produce('system-events', message);
  }
}

// Singleton instance
export const eventProducer = EventProducer.getInstance();

// Default export
export default eventProducer;