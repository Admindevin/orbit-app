import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Kafka } from 'kafkajs';
import { EachMessagePayload } from 'kafkajs';
import { BigQueryService } from './analytics.bigquery';
import { AnalyticsEvent } from './event.model';

@Injectable()
export class AnalyticsConsumer implements OnApplicationBootstrap {
  private readonly logger = new Logger(AnalyticsConsumer.name);
  private kafka: Kafka;
  private consumer: any;

  constructor(
    @Inject('KAFKA_CLIENT') kafkaClient: Kafka,
    private readonly bigQueryService: BigQueryService
  ) {
    this.kafka = kafkaClient;
  }

  async onApplicationBootstrap() {
    await this.initializeConsumer();
  }

  private async initializeConsumer() {
    try {
      const groupId = `analytics-consumer-group-${process.env.NODE_ENV || 'development'}`;
      
      this.consumer = this.kafka.consumer({ 
        groupId,
        sessionTimeout: 30000,
        rebalanceTimeout: 60000,
        heartbeatInterval: 10000
      });

      await this.consumer.connect();
      await this.consumer.subscribe({ 
        topic: 'analytics-events', 
        fromBeginning: false 
      });

      await this.consumer.run({
        eachMessage: async (payload: EachMessagePayload) => {
          await this.processMessage(payload);
        },
        eachBatch: async (payload: any) => {
          // Alternative processing method for higher throughput
          await this.processBatch(payload);
        }
      });

      this.logger.log('Kafka analytics consumer started successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Kafka consumer', error);
      // Retry logic could be implemented here
    }
  }

  private async processMessage(payload: EachMessagePayload) {
    const { message, partition, topic } = payload;
    
    try {
      const eventData = JSON.parse(message.value.toString());
      const event = new AnalyticsEvent(eventData);
      
      // Insert into BigQuery
      await this.bigQueryService.insertEvent(event);
      
      this.logger.debug(`Processed event from partition ${partition}: ${event.eventName}`);
    } catch (error) {
      this.logger.error(`Error processing message from partition ${partition}`, error);
      
      // Dead letter queue pattern: move problematic messages to another topic
      await this.handleProcessingError(message, partition, topic, error);
    }
  }

  private async processBatch(payload: any) {
    const { batch, resolveOffset, commitOffsets } = payload;
    const events = [];
    
    for (const message of batch.messages) {
      try {
        const eventData = JSON.parse(message.value.toString());
        events.push(new AnalyticsEvent(eventData));
        resolveOffset(message.offset);
      } catch (error) {
        this.logger.error('Error parsing message in batch', error);
      }
    }
    
    if (events.length > 0) {
      try {
        await this.bigQueryService.batchInsertEvents(events);
        await commitOffsets();
        this.logger.debug(`Processed batch of ${events.length} events`);
      } catch (error) {
        this.logger.error('Error processing batch', error);
      }
    }
  }

  private async handleProcessingError(
    message: any, 
    partition: number, 
    topic: string, 
    error: Error
  ) {
    try {
      const deadLetterProducer = this.kafka.producer();
      await deadLetterProducer.connect();
      
      await deadLetterProducer.send({
        topic: `${topic}-dead-letter`,
        messages: [{
          value: message.value,
          headers: {
            originalTopic: topic,
            partition: partition.toString(),
            error: error.message,
            timestamp: new Date().toISOString()
          }
        }]
      });
      
      await deadLetterProducer.disconnect();
      this.logger.warn(`Moved problematic message to dead letter topic`);
    } catch (dlqError) {
      this.logger.error('Failed to move message to dead letter queue', dlqError);
    }
  }

  async onApplicationShutdown() {
    if (this.consumer) {
      await this.consumer.disconnect();
    }
  }
}