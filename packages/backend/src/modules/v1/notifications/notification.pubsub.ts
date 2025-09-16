import { PubSub } from '@google-cloud/pubsub';
import { createPubSubClient, PUBSUB_TOPICS, PUBSUB_SUBSCRIPTIONS } from '../../../../config/pubsub.config';
import { notificationService } from './notification.service';
import { NotificationType } from './notification.model';

const pubsub = createPubSubClient();

export interface NotificationMessage {
  type: string;
  userId: string;
  fromUserId?: string;
  notificationType?: NotificationType;
  title?: string;
  message?: string;
  data?: any;
  timestamp: string;
}

export class NotificationPubSub {
  private subscription: any;

  constructor() {
    this.initializeSubscription();
  }

  private async initializeSubscription(): Promise<void> {
    try {
      const topic = pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS);
      const subscription = topic.subscription(PUBSUB_SUBSCRIPTIONS.NOTIFICATION_DISPATCHER);
      
      // Check if subscription exists, create if not
      const [exists] = await subscription.exists();
      if (!exists) {
        await subscription.create();
        console.log('Created notification subscription');
      }

      this.subscription = subscription;
      this.startMessageHandler();
    } catch (error) {
      console.error('Failed to initialize notification subscription:', error);
      setTimeout(() => this.initializeSubscription(), 5000); // Retry after 5 seconds
    }
  }

  private startMessageHandler(): void {
    this.subscription.on('message', this.handleMessage.bind(this));
    this.subscription.on('error', this.handleError.bind(this));
    
    console.log('Notification message handler started');
  }

  private async handleMessage(message: any): Promise<void> {
    try {
      const data = JSON.parse(message.data.toString()) as NotificationMessage;
      console.log('Received notification message:', data);

      await this.processNotification(data);

      message.ack();
      console.log('Notification message processed successfully');
    } catch (error) {
      console.error('Failed to process notification message:', error);
      message.nack(); // Retry the message
    }
  }

  private async processNotification(data: NotificationMessage): Promise<void> {
    switch (data.type) {
      case 'NOTIFICATION_CREATED':
        await this.handleNotificationCreated(data);
        break;
      case 'LIKE_CREATED':
        await this.handleLikeCreated(data);
        break;
      case 'COMMENT_CREATED':
        await this.handleCommentCreated(data);
        break;
      case 'FOLLOW_CREATED':
        await this.handleFollowCreated(data);
        break;
      case 'MENTION_DETECTED':
        await this.handleMentionDetected(data);
        break;
      case 'SYSTEM_ALERT':
        await this.handleSystemAlert(data);
        break;
      default:
        console.warn('Unknown notification type:', data.type);
    }
  }

  private async handleNotificationCreated(data: NotificationMessage): Promise<void> {
    // This is a direct notification creation request
    if (data.title && data.message) {
      await notificationService.createNotification({
        userId: data.userId,
        fromUserId: data.fromUserId,
        type: data.notificationType as NotificationType || 'SYSTEM',
        title: data.title,
        message: data.message,
        data: data.data
      });
    }
  }

  private async handleLikeCreated(data: NotificationMessage): Promise<void> {
    if (data.fromUserId && data.data?.postId) {
      await notificationService.createLikeNotification(
        data.userId,
        data.fromUserId,
        data.data.postId
      );
    }
  }

  private async handleCommentCreated(data: NotificationMessage): Promise<void> {
    if (data.fromUserId && data.data?.postId && data.data?.commentId) {
      await notificationService.createCommentNotification(
        data.userId,
        data.fromUserId,
        data.data.postId,
        data.data.commentId
      );
    }
  }

  private async handleFollowCreated(data: NotificationMessage): Promise<void> {
    if (data.fromUserId) {
      await notificationService.createFollowNotification(
        data.userId,
        data.fromUserId
      );
    }
  }

  private async handleMentionDetected(data: NotificationMessage): Promise<void> {
    if (data.fromUserId && data.data?.postId) {
      await notificationService.createMentionNotification(
        data.userId,
        data.fromUserId,
        data.data.postId,
        data.data.commentId
      );
    }
  }

  private async handleSystemAlert(data: NotificationMessage): Promise<void> {
    if (data.title && data.message) {
      await notificationService.createSystemNotification(
        data.userId,
        data.title,
        data.message,
        data.data
      );
    }
  }

  private handleError(error: Error): void {
    console.error('Notification subscription error:', error);
  }

  async publishNotification(message: NotificationMessage): Promise<void> {
    try {
      const data = Buffer.from(JSON.stringify(message));
      await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({ data });
      console.log('Notification message published successfully');
    } catch (error) {
      console.error('Failed to publish notification message:', error);
      throw error;
    }
  }

  async publishBulkNotifications(messages: NotificationMessage[]): Promise<void> {
    try {
      const publishPromises = messages.map(message => 
        this.publishNotification(message)
      );
      await Promise.all(publishPromises);
      console.log(`Bulk notifications published: ${messages.length} messages`);
    } catch (error) {
      console.error('Failed to publish bulk notifications:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.subscription) {
      await this.subscription.close();
      console.log('Notification subscription closed');
    }
  }
}

// Singleton instance
export const notificationPubSub = new NotificationPubSub();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down notification pub/sub...');
  await notificationPubSub.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down notification pub/sub...');
  await notificationPubSub.close();
  process.exit(0);
});