import { Kafka, Admin } from 'kafkajs';
import { createKafkaClient } from './kafka.config';

export interface TopicConfig {
  topic: string;
  numPartitions: number;
  replicationFactor: number;
  configEntries: { name: string; value: string }[];
}

export class TopicManager {
  private kafka: Kafka;
  private admin: Admin;

  constructor() {
    this.kafka = createKafkaClient();
    this.admin = this.kafka.admin();
  }

  async connect(): Promise<void> {
    await this.admin.connect();
  }

  async disconnect(): Promise<void> {
    await this.admin.disconnect();
  }

  async createTopic(config: TopicConfig): Promise<void> {
    const { topic, numPartitions, replicationFactor, configEntries } = config;
    
    await this.admin.createTopics({
      topics: [{
        topic,
        numPartitions,
        replicationFactor,
        configEntries,
      }],
    });
  }

  async deleteTopic(topic: string): Promise<void> {
    await this.admin.deleteTopics({
      topics: [topic],
    });
  }

  async listTopics(): Promise<string[]> {
    return this.admin.listTopics();
  }

  async getTopicMetadata(topic: string): Promise<any> {
    const metadata = await this.admin.fetchTopicMetadata({ topics: [topic] });
    return metadata.topics[0];
  }

  async increasePartitions(topic: string, newPartitionCount: number): Promise<void> {
    await this.admin.createPartitions({
      topicPartitions: [{
        topic,
        count: newPartitionCount,
      }],
    });
  }
}

// Default topics for Orbit App
export const ORBIT_TOPICS = {
  USER_EVENTS: 'user-events',
  POST_EVENTS: 'post-events',
  NOTIFICATION_EVENTS: 'notification-events',
  ANALYTICS_EVENTS: 'analytics-events',
} as const;

export const DEFAULT_TOPIC_CONFIGS: TopicConfig[] = [
  {
    topic: ORBIT_TOPICS.USER_EVENTS,
    numPartitions: 10,
    replicationFactor: 2,
    configEntries: [
      { name: 'retention.ms', value: '604800000' }, // 7 days
    ],
  },
  {
    topic: ORBIT_TOPICS.POST_EVENTS,
    numPartitions: 20,
    replicationFactor: 2,
    configEntries: [
      { name: 'retention.ms', value: '2592000000' }, // 30 days
    ],
  },
  {
    topic: ORBIT_TOPICS.NOTIFICATION_EVENTS,
    numPartitions: 5,
    replicationFactor: 2,
    configEntries: [
      { name: 'retention.ms', value: '86400000' }, // 1 day
    ],
  },
  {
    topic: ORBIT_TOPICS.ANALYTICS_EVENTS,
    numPartitions: 15,
    replicationFactor: 2,
    configEntries: [
      { name: 'retention.ms', value: '2592000000' }, // 30 days
    ],
  },
];