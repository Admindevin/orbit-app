import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { PubSub, Message } from '@google-cloud/pubsub';
import { getEnvironment } from '../config/env';
import { logger } from '../logger/logger';

const env = getEnvironment();

export interface EventHandler {
  (message: any, metadata: {
    topic: string;
    partition: number;
    offset: string;
    timestamp: Date;
    key?: string;
  }): Promise<void>;
}

export interface ConsumerOptions {
  groupId: string;
  fromBeginning?: boolean;
  autoCommit?: boolean;
  autoCommitInterval?: number;
  maxBytes?: number;
  maxBytesPerPartition?: number;
  maxWaitTime?: number;
}

export class EventConsumer {
  private static instance: EventConsumer;
  private kafka: Kafka;
  private consumers: Map<string, Consumer> = new Map();
  private pubsub: PubSub | null = null;
  private handlers: Map<string, EventHandler[]> = new Map();

  private constructor() {
    this.kafka = new Kafka({
      clientId: `orbit-app-consumer-${process.env.NODE_ENV || 'development'}`,
      brokers: env.KAFKA_BROKERS?.split(',') || ['localhost:9092'],
      ssl: env.KAFKA_SSL === 'true',
      sasl: env.KAFKA_USERNAME ? {
        mechanism: 'plain',
        username: env.KAFKA_USERNAME,
        password: env.KAFKA_PASSWORD || ''
      } : undefined
    });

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

  public static getInstance(): EventConsumer {
    if (!EventConsumer.instance) {
      EventConsumer.instance = new EventConsumer();
    }
    return EventConsumer.instance;
  }

  public async subscribeToKafka(
    topic: string,
    handler: EventHandler,
    options: ConsumerOptions
  ): Promise<void> {
    try {
      const consumer = this.kafka.consumer({
        groupId: options.groupId,
        maxBytes: options.maxBytes || 1048576, // 1MB
        maxBytesPerPartition: options.maxBytesPerPartition || 1048576,
        maxWaitTime: options.maxWaitTime || 5000,
        sessionTimeout: 30000,
        rebalanceTimeout: 60000,
        heartbeatInterval: 3000
      });

      await consumer.connect();
      await consumer.subscribe({
        topic,
        fromBeginning: options.fromBeginning || false
      });

      // Store handler
      if (!this.handlers.has(topic)) {
        this.handlers.set(topic, []);
      }
      this.handlers.get(topic)!.push(handler);

      // Start consuming
      await consumer.run({
        autoCommit: options.autoCommit !== false,
        autoCommitInterval: options.autoCommitInterval || 5000,
        eachMessage: async (payload: EachMessagePayload) => {
          await this.handleKafkaMessage(payload);
        }
      });

      this.consumers.set(`${topic}-${options.groupId}`, consumer);

      logger.info('Kafka consumer subscribed successfully', {
        topic,
        groupId: options.groupId
      });

    } catch (error) {
      logger.error('Failed to subscribe to Kafka topic', {
        topic,
        error: error.message
      });
      throw error;
    }
  }

  public async subscribeToPubSub(
    subscriptionName: string,
    handler: EventHandler
  ): Promise<void> {
    if (!this.pubsub) {
      throw new Error('Pub/Sub not configured');
    }

    try {
      const subscription = this.pubsub.subscription(subscriptionName);
      
      // Store handler
      if (!this.handlers.has(subscriptionName)) {
        this.handlers.set(subscriptionName, []);
      }
      this.handlers.get(subscriptionName)!.push(handler);

      // Start listening
      subscription.on('message', async (message: Message) => {
        await this.handlePubSubMessage(subscriptionName, message);
      });

      subscription.on('error', (error: Error) => {
        logger.error('Pub/Sub subscription error', {
          subscriptionName,
          error: error.message
        });
      });

      logger.info('Pub/Sub subscription created successfully', { subscriptionName });

    } catch (error) {
      logger.error('Failed to subscribe to Pub/Sub', {
        subscriptionName,
        error: error.message
      });
      throw error;
    }
  }

  private async handleKafkaMessage(payload: EachMessagePayload): Promise<void> {
    const { topic, partition, message } = payload;
    const handlers = this.handlers.get(topic) || [];

    try {
      const messageValue = message.value?.toString();
      if (!messageValue) {
        logger.warn('Received empty Kafka message', { topic, partition });
        return;
      }

      const parsedMessage = JSON.parse(messageValue);
      const metadata = {
        topic,
        partition,
        offset: message.offset,
        timestamp: new Date(parseInt(message.timestamp)),
        key: message.key?.toString()
      };

      // Execute all handlers for this topic
      for (const handler of handlers) {
        try {
          await handler(parsedMessage, metadata);
        } catch (error) {
          logger.error('Handler execution failed', {
            topic,
            partition,
            offset: message.offset,
            error: error.message
          });
        }
      }

    } catch (error) {
      logger.error('Failed to process Kafka message', {
        topic,
        partition,
        offset: message.offset,
        error: error.message
      });
    }
  }

  private async handlePubSubMessage(
    subscriptionName: string,
    message: Message
  ): Promise<void> {
    const handlers = this.handlers.get(subscriptionName) || [];

    try {
      const messageData = message.data.toString();
      const parsedMessage = JSON.parse(messageData);
      const metadata = {
        topic: subscriptionName,
        partition: 0,
        offset: message.id,
        timestamp: new Date(),
        key: message.attributes.key
      };

      // Execute all handlers for this subscription
      for (const handler of handlers) {
        try {
          await handler(parsedMessage, metadata);
        } catch (error) {
          logger.error('Handler execution failed', {
            subscriptionName,
            messageId: message.id,
            error: error.message
          });
        }
      }

      // Acknowledge message
      message.ack();

    } catch (error) {
      logger.error('Failed to process Pub/Sub message', {
        subscriptionName,
        messageId: message.id,
        error: error.message
      });
      message.nack(); // Negative acknowledgment for retry
    }
  }

  public async createKafkaTopic(topic: string, partitions: number = 3): Promise<void> {
    try {
      const admin = this.kafka.admin();
      await admin.connect();

      const topicConfig = {
        topic,
        numPartitions: partitions,
        replicationFactor: 1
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

  public async getConsumerLag(topic: string, groupId: string): Promise<any> {
    try {
      const admin = this.kafka.admin();
      await admin.connect();

      const offsets = await admin.fetchOffsets({
        groupId,
        topics: [topic]
      });

      const topicOffsets = await admin.fetchTopicOffsets(topic);

      await admin.disconnect();

      return {
        groupId,
        topic,
        offsets: offsets[0]?.partitions,
        topicOffsets
      };

    } catch (error) {
      logger.error('Failed to get consumer lag', { topic, groupId, error: error.message });
      throw error;
    }
  }

  public async pauseConsumption(topic: string, groupId: string): Promise<void> {
    const consumerKey = `${topic}-${groupId}`;
    const consumer = this.consumers.get(consumerKey);

    if (consumer) {
      await consumer.pause([{ topic }]);
      logger.info('Consumption paused', { topic, groupId });
    }
  }

  public async resumeConsumption(topic: string, groupId: string): Promise<void> {
    const consumerKey = `${topic}-${groupId}`;
    const consumer = this.consumers.get(consumerKey);

    if (consumer) {
      await consumer.resume([{ topic }]);
      logger.info('Consumption resumed', { topic, groupId });
    }
  }

  public async shutdown(): Promise<void> {
    // Disconnect all Kafka consumers
    for (const [key, consumer] of this.consumers.entries()) {
      try {
        await consumer.disconnect();
        logger.info('Kafka consumer disconnected', { consumerKey: key });
      } catch (error) {
        logger.error('Failed to disconnect consumer', { consumerKey: key, error: error.message });
      }
    }

    this.consumers.clear();
    this.handlers.clear();

    logger.info('Event consumer shutdown completed');
  }

  public async healthCheck(): Promise<{
    kafka: boolean;
    pubsub: boolean;
    consumers: number;
    handlers: number;
  }> {
    const result = {
      kafka: false,
      pubsub: false,
      consumers: this.consumers.size,
      handlers: Array.from(this.handlers.values()).reduce((acc, handlers) => acc + handlers.length, 0)
    };

    try {
      // Check Kafka connection
      const admin = this.kafka.admin();
      await admin.connect();
      await admin.listTopics();
      await admin.disconnect();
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

  // High-level consumer methods
  public async subscribeToUserEvents(handler: EventHandler): Promise<void> {
    await this.subscribeToKafka('user-events', handler, {
      groupId: 'user-events-group',
      fromBeginning: false,
      autoCommit: true
    });
  }

  public async subscribeToContentEvents(handler: EventHandler): Promise<void> {
    await this.subscribeToKafka('content-events', handler, {
      groupId: 'content-events-group',
      fromBeginning: false,
      autoCommit: true
    });
  }

  public async subscribeToAnalyticsEvents(handler: EventHandler): Promise<void> {
    // Subscribe to both Kafka and Pub/Sub for analytics
    await this.subscribeToKafka('analytics-events', handler, {
      groupId: 'analytics-events-group',
      fromBeginning: false,
      autoCommit: true
    });

    if (this.pubsub) {
      await this.subscribeToPubSub('analytics-events-sub', handler);
    }
  }

  public async subscribeToSystemEvents(handler: EventHandler): Promise<void> {
    await this.subscribeToKafka('system-events', handler, {
      groupId: 'system-events-group',
      fromBeginning: true, // Read all system events from beginning
      autoCommit: true
    });
  }
}

// Singleton instance
export const eventConsumer = EventConsumer.getInstance();

// Default export
export default eventConsumer;