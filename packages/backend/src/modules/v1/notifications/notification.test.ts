import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { NotificationService } from './notification.service';
import { NotificationRepository } from './notification.repository';
import { authRepository } from '../auth/auth.repository';
import { NotificationType } from './notification.model';

// Mock dependencies
jest.mock('./notification.repository');
jest.mock('../auth/auth.repository');
jest.mock('../../../../config/pubsub.config');

const mockNotificationRepository = new NotificationRepository() as jest.Mocked<NotificationRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const notificationService = new NotificationService();

describe('NotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createNotification', () => {
    it('should create a notification successfully', async () => {
      const notificationData = {
        userId: 'user123',
        type: 'LIKE' as NotificationType,
        title: 'Test Notification',
        message: 'This is a test notification'
      };

      const mockUser = { id: 'user123', isActive: true } as any;
      const mockNotification = { id: 'notif123', ...notificationData } as any;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockNotificationRepository.createNotification.mockResolvedValue(mockNotification);

      const result = await notificationService.createNotification(notificationData);

      expect(result).toEqual(mockNotification);
      expect(mockNotificationRepository.createNotification).toHaveBeenCalledWith(notificationData);
    });

    it('should throw error if user not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        notificationService.createNotification({
          userId: 'user123',
          type: 'LIKE',
          title: 'Test',
          message: 'Test'
        })
      ).rejects.toThrow('User not found or inactive');
    });
  });

  describe('getUserNotifications', () => {
    it('should retrieve user notifications', async () => {
      const userId = 'user123';
      const mockNotifications = [
        { id: 'notif1', user_id: userId },
        { id: 'notif2', user_id: userId }
      ] as any[];

      mockNotificationRepository.findByUserId.mockResolvedValue(mockNotifications);

      const result = await notificationService.getUserNotifications(userId);

      expect(result).toHaveLength(2);
      expect(mockNotificationRepository.findByUserId).toHaveBeenCalledWith(userId, 1, 20);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notificationId = 'notif123';
      const mockNotification = { id: notificationId, user_id: 'user123' } as any;

      mockNotificationRepository.markAsRead.mockResolvedValue(mockNotification);

      const result = await notificationService.markAsRead(notificationId);

      expect(result).toEqual(mockNotification);
      expect(mockNotificationRepository.markAsRead).toHaveBeenCalledWith(notificationId);
    });
  });

  describe('getUnreadCount', () => {
    it('should return unread count', async () => {
      const userId = 'user123';
      mockNotificationRepository.getUnreadCount.mockResolvedValue(5);

      const result = await notificationService.getUnreadCount(userId);

      expect(result).toBe(5);
      expect(mockNotificationRepository.getUnreadCount).toHaveBeenCalledWith(userId);
    });
  });

  describe('createLikeNotification', () => {
    it('should create like notification', async () => {
      const userId = 'user123';
      const fromUserId = 'user456';
      const postId = 'post123';

      const mockFromUser = { id: fromUserId, username: 'testuser' } as any;
      const mockNotification = { id: 'notif123' } as any;

      mockAuthRepository.findById.mockResolvedValue(mockFromUser);
      mockNotificationRepository.createNotification.mockResolvedValue(mockNotification);

      const result = await notificationService.createLikeNotification(userId, fromUserId, postId);

      expect(result).toEqual(mockNotification);
      expect(mockNotificationRepository.createNotification).toHaveBeenCalledWith({
        userId,
        fromUserId,
        type: 'LIKE',
        title: 'New Like',
        message: 'testuser liked your post',
        data: { postId }
      });
    });
  });

  describe('createCommentNotification', () => {
    it('should create comment notification', async () => {
      const userId = 'user123';
      const fromUserId = 'user456';
      const postId = 'post123';
      const commentId = 'comment123';

      const mockFromUser = { id: fromUserId, username: 'testuser' } as any;
      const mockNotification = { id: 'notif123' } as any;

      mockAuthRepository.findById.mockResolvedValue(mockFromUser);
      mockNotificationRepository.createNotification.mockResolvedValue(mockNotification);

      const result = await notificationService.createCommentNotification(userId, fromUserId, postId, commentId);

      expect(result).toEqual(mockNotification);
      expect(mockNotificationRepository.createNotification).toHaveBeenCalledWith({
        userId,
        fromUserId,
        type: 'COMMENT',
        title: 'New Comment',
        message: 'testuser commented on your post',
        data: { postId, commentId }
      });
    });
  });

  describe('createFollowNotification', () => {
    it('should create follow notification', async () => {
      const userId = 'user123';
      const fromUserId = 'user456';

      const mockFromUser = { id: fromUserId, username: 'testuser' } as any;
      const mockNotification = { id: 'notif123' } as any;

      mockAuthRepository.findById.mockResolvedValue(mockFromUser);
      mockNotificationRepository.createNotification.mockResolvedValue(mockNotification);

      const result = await notificationService.createFollowNotification(userId, fromUserId);

      expect(result).toEqual(mockNotification);
      expect(mockNotificationRepository.createNotification).toHaveBeenCalledWith({
        userId,
        fromUserId,
        type: 'FOLLOW',
        title: 'New Follower',
        message: 'testuser started following you',
        data: {}
      });
    });
  });

  describe('cleanupExpiredNotifications', () => {
    it('should cleanup expired notifications', async () => {
      mockNotificationRepository.cleanupExpired.mockResolvedValue(10);

      const result = await notificationService.cleanupExpiredNotifications();

      expect(result).toBe(10);
      expect(mockNotificationRepository.cleanupExpired).toHaveBeenCalled();
    });
  });
});