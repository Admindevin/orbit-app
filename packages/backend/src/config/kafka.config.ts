import { Kafka, KafkaConfig, logLevel } from 'kafkajs';

export interface KafkaConsumerConfig {
  groupId: string;
  sessionTimeout?: number;
  rebalanceTimeout?: number;
  heartbeatInterval?: number;
}

export const getKafkaConfig = (): KafkaConfig => ({
  clientId: process.env.KAFKA_CLIENT_ID || 'orbit-app',
  brokers: process.env.KAFKA_BROKERS ? process.env.KAFKA_BROKERS.split(',') : ['localhost:9092'],
  logLevel: logLevel.ERROR,
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

export const getKafkaConsumerConfig = (): KafkaConsumerConfig => ({
  groupId: process.env.KAFKA_CONSUMER_GROUP_ID || 'orbit-consumer-group',
  sessionTimeout: 30000,
  rebalanceTimeout: 60000,
  heartbeatInterval: 3000
});

export const createKafkaClient = (): Kafka => {
  const config = getKafkaConfig();
  return new Kafka(config);
};