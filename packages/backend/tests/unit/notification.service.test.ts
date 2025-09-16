import { NotificationService } from '../../modules/v1/notifications/notification.service';
import { notificationRepository } from '../../modules/v1/notifications/notification.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { logger } from '../../logger/logger';
import { eventProducer } from '../../queues/event.producer';

jest.mock('../../modules/v1/notifications/notification.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../logger/logger');
jest.mock('../../queues/event.producer');

describe('NotificationService', () => {
  let notificationService: NotificationService;

  beforeEach(() => {
    notificationService = new NotificationService();
    jest.clearAllMocks();
  });

  describe('createNotification', () => {
    it('should create notification successfully', async () => {
      const notificationData = {
        userId: 'user-123',
        type: 'like',
        title: 'New like',
        message: 'Someone liked your post'
      };

      const mockUser = { id: 'user-123', isActive: true };
      const mockNotification = {
        id: 'notif-123',
        ...notificationData,
        save: jest.fn().mockResolvedValue(true)
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (notificationRepository.create as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.createNotification(notificationData);

      expect(result.success).toBe(true);
      expect(result.data.title).toBe(notificationData.title);
      expect(eventProducer.produceSystemEvent).toHaveBeenCalled();
    });

    it('should validate notification data', async () => {
      const notificationData = {
        userId: 'user-123',
        type: '',
        title: 'New like',
        message: 'Someone liked your post'
      };

      const result = await notificationService.createNotification(notificationData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Validation failed');
    });

    it('should return error for inactive user', async () => {
      const notificationData = {
        userId: 'user-123',
        type: 'like',
        title: 'New like',
        message: 'Someone liked your post'
      };

      (userRepository.findById as jest.Mock).mockResolvedValue({
        id: 'user-123',
        isActive: false
      });

      const result = await notificationService.createNotification(notificationData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User is inactive');
    });
  });

  describe('getUserNotifications', () => {
    it('should get user notifications successfully', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 10;

      const mockNotifications = [
        { id: 'notif-1', userId, title: 'Notification 1' },
        { id: 'notif-2', userId, title: 'Notification 2' }
      ];

      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 2,
        page,
        limit
      });

      const result = await notificationService.getUserNotifications(userId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.notifications).toHaveLength(2);
      expect(result.data.pagination.total).toBe(2);
    });

    it('should handle empty notifications', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 10;

      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: [],
        total: 0,
        page,
        limit
      });

      const result = await notificationService.getUserNotifications(userId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.notifications).toHaveLength(0);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read successfully', async () => {
      const userId = 'user-123';
      const notificationId = 'notif-123';

      const mockNotification = {
        id: notificationId,
        userId,
        isRead: false,
        save: jest.fn().mockResolvedValue(true)
      };

      (notificationRepository.findById as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.markAsRead(userId, notificationId);

      expect(result.success).toBe(true);
      expect(mockNotification.isRead).toBe(true);
      expect(mockNotification.save).toHaveBeenCalled();
    });

    it('should return error for unauthorized access', async () => {
      const userId = 'user-123';
      const notificationId = 'notif-123';

      const mockNotification = {
        id: notificationId,
        userId: 'different-user',
        isRead: false
      };

      (notificationRepository.findById as jest.Mock).mockResolvedValue(mockNotification);

      const result = await notificationService.markAsRead(userId, notificationId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Notification not found');
    });
  });
});