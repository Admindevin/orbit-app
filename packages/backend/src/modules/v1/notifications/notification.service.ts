import { INotification, NotificationType, NotificationStatus } from './notification.model';
import { NotificationRepository, CreateNotificationData } from './notification.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { authRepository } from '../auth/auth.repository';

const notificationRepository = new NotificationRepository();
const pubsub = createPubSubClient();

export interface NotificationResponse extends INotification {
  fromUser?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
}

export class NotificationService {
  async createNotification(notificationData: CreateNotificationData): Promise<INotification> {
    // Verify user exists
    const user = await authRepository.findById(notificationData.userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    // Verify fromUser exists if provided
    if (notificationData.fromUserId) {
      const fromUser = await authRepository.findById(notificationData.fromUserId);
      if (!fromUser || !fromUser.isActive) {
        throw new Error('From user not found or inactive');
      }
    }

    const notification = await notificationRepository.createNotification(notificationData);

    // Publish notification created event
    await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'NOTIFICATION_CREATED',
        notificationId: notification.id,
        userId: notificationData.userId,
        notificationType: notificationData.type,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'NOTIFICATION_CREATED',
        user_id: notificationData.userId,
        notification_type: notificationData.type
      }
    });

    return notification;
  }

  async getNotificationById(id: string): Promise<NotificationResponse> {
    const notification = await notificationRepository.findById(id);
    if (!notification) {
      throw new Error('Notification not found');
    }

    return this.enrichNotificationWithUser(notification);
  }

  async getUserNotifications(userId: string, page: number = 1, limit: number = 20): Promise<NotificationResponse[]> {
    const notifications = await notificationRepository.findByUserId(userId, page, limit);
    return this.enrichNotificationsWithUsers(notifications);
  }

  async getUnreadNotifications(userId: string, page: number = 1, limit: number = 20): Promise<NotificationResponse[]> {
    const notifications = await notificationRepository.findByFilter(
      { userId, status: 'UNREAD' },
      page,
      limit
    );
    return this.enrichNotificationsWithUsers(notifications);
  }

  async getNotificationsByType(userId: string, type: NotificationType, page: number = 1, limit: number = 20): Promise<NotificationResponse[]> {
    const notifications = await notificationRepository.findByFilter(
      { userId, type },
      page,
      limit
    );
    return this.enrichNotificationsWithUsers(notifications);
  }

  async markAsRead(id: string): Promise<INotification> {
    const notification = await notificationRepository.markAsRead(id);
    
    // Publish notification read event
    await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'NOTIFICATION_READ',
        notificationId: id,
        userId: notification.user_id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'NOTIFICATION_READ',
        user_id: notification.user_id
      }
    });

    return notification;
  }

  async markAllAsRead(userId: string): Promise<number> {
    const count = await notificationRepository.markAllAsRead(userId);
    
    // Publish all notifications read event
    await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'ALL_NOTIFICATIONS_READ',
        userId,
        count,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'ALL_NOTIFICATIONS_READ',
        user_id: userId
      }
    });

    return count;
  }

  async markAsArchived(id: string): Promise<INotification> {
    const notification = await notificationRepository.markAsArchived(id);
    
    // Publish notification archived event
    await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'NOTIFICATION_ARCHIVED',
        notificationId: id,
        userId: notification.user_id,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'NOTIFICATION_ARCHIVED',
        user_id: notification.user_id
      }
    });

    return notification;
  }

  async deleteNotification(id: string): Promise<boolean> {
    const notification = await notificationRepository.findById(id);
    if (!notification) {
      throw new Error('Notification not found');
    }

    const deleted = await notificationRepository.deleteNotification(id);
    
    if (deleted) {
      // Publish notification deleted event
      await pubsub.topic(PUBSUB_TOPICS.NOTIFICATION_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'NOTIFICATION_DELETED',
          notificationId: id,
          userId: notification.user_id,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'NOTIFICATION_DELETED',
          user_id: notification.user_id
        }
      });
    }

    return deleted;
  }

  async getUnreadCount(userId: string): Promise<number> {
    return notificationRepository.getUnreadCount(userId);
  }

  async getStats(userId: string): Promise<{ total: number; unread: number; byType: Record<string, number> }> {
    return notificationRepository.getStats(userId);
  }

  async createLikeNotification(userId: string, fromUserId: string, postId: string): Promise<INotification> {
    const fromUser = await authRepository.findById(fromUserId);
    if (!fromUser) {
      throw new Error('From user not found');
    }

    return this.createNotification({
      userId,
      fromUserId,
      type: 'LIKE',
      title: 'New Like',
      message: `${fromUser.username} liked your post`,
      data: { postId }
    });
  }

  async createCommentNotification(userId: string, fromUserId: string, postId: string, commentId: string): Promise<INotification> {
    const fromUser = await authRepository.findById(fromUserId);
    if (!fromUser) {
      throw new Error('From user not found');
    }

    return this.createNotification({
      userId,
      fromUserId,
      type: 'COMMENT',
      title: 'New Comment',
      message: `${fromUser.username} commented on your post`,
      data: { postId, commentId }
    });
  }

  async createFollowNotification(userId: string, fromUserId: string): Promise<INotification> {
    const fromUser = await authRepository.findById(fromUserId);
    if (!fromUser) {
      throw new Error('From user not found');
    }

    return this.createNotification({
      userId,
      fromUserId,
      type: 'FOLLOW',
      title: 'New Follower',
      message: `${fromUser.username} started following you`,
      data: {}
    });
  }

  async createMentionNotification(userId: string, fromUserId: string, postId: string, commentId?: string): Promise<INotification> {
    const fromUser = await authRepository.findById(fromUserId);
    if (!fromUser) {
      throw new Error('From user not found');
    }

    return this.createNotification({
      userId,
      fromUserId,
      type: 'MENTION',
      title: 'You were mentioned',
      message: `${fromUser.username} mentioned you in a ${commentId ? 'comment' : 'post'}`,
      data: { postId, commentId }
    });
  }

  async createSystemNotification(userId: string, title: string, message: string, data?: any): Promise<INotification> {
    return this.createNotification({
      userId,
      type: 'SYSTEM',
      title,
      message,
      data,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days for system notifications
    });
  }

  async createAnnouncementNotification(userIds: string[], title: string, message: string, data?: any): Promise<number> {
    let createdCount = 0;
    
    for (const userId of userIds) {
      try {
        await this.createNotification({
          userId,
          type: 'ANNOUNCEMENT',
          title,
          message,
          data,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
        });
        createdCount++;
      } catch (error) {
        console.error(`Failed to create announcement for user ${userId}:`, error);
      }
    }

    return createdCount;
  }

  private enrichNotificationWithUser(notification: any): NotificationResponse {
    return {
      ...notification,
      fromUser: notification.from_user_id ? {
        id: notification.from_user_id,
        username: notification.username,
        firstName: notification.first_name,
        lastName: notification.last_name,
        avatar: notification.avatar
      } : undefined
    };
  }

  private enrichNotificationsWithUsers(notifications: any[]): NotificationResponse[] {
    return notifications.map(notification => this.enrichNotificationWithUser(notification));
  }

  async cleanupExpiredNotifications(): Promise<number> {
    return notificationRepository.cleanupExpired();
  }

  async getNotificationsForPush(): Promise<INotification[]> {
    return notificationRepository.getNotificationsForPush();
  }

  async updatePushStatus(id: string, isSent: boolean): Promise<void> {
    await notificationRepository.updatePushStatus(id, isSent);
  }
}

export const notificationService = new NotificationService();