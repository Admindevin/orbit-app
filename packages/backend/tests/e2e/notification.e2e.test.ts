import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { notificationRepository } from '../../modules/v1/notifications/notification.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/notifications/notification.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../utils/crypto.util');

describe('Notification E2E Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Notification System', () => {
    const testUser = {
      id: 'notif-user-123',
      email: 'notif@example.com',
      firstName: 'Notification',
      lastName: 'User',
      isActive: true,
      isVerified: true,
      notificationSettings: {
        email: true,
        push: true,
        inApp: true
      }
    };

    const authToken = 'notif-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should handle complete notification lifecycle', async () => {
      // Step 1: Get initial notifications (empty)
      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const initialResponse = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(initialResponse.body.success).toBe(true);
      expect(initialResponse.body.data.notifications).toHaveLength(0);

      // Step 2: Simulate receiving notifications
      const mockNotifications = [
        {
          id: 'notif-1',
          userId: testUser.id,
          type: 'like',
          title: 'New Like',
          message: 'Someone liked your post',
          isRead: false,
          createdAt: new Date().toISOString()
        },
        {
          id: 'notif-2',
          userId: testUser.id,
          type: 'comment',
          title: 'New Comment',
          message: 'Someone commented on your post',
          isRead: false,
          createdAt: new Date().toISOString()
        },
        {
          id: 'notif-3',
          userId: testUser.id,
          type: 'follow',
          title: 'New Follower',
          message: 'Someone started following you',
          isRead: false,
          createdAt: new Date().toISOString()
        }
      ];

      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 3,
        page: 1,
        limit: 10
      });

      const updatedResponse = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(updatedResponse.body.success).toBe(true);
      expect(updatedResponse.body.data.notifications).toHaveLength(3);
      expect(updatedResponse.body.data.unreadCount).toBe(3);

      // Step 3: Mark one notification as read
      const notificationToRead = mockNotifications[0];
      (notificationRepository.findById as jest.Mock).mockResolvedValue({
        ...notificationToRead,
        save: jest.fn().mockResolvedValue(true)
      });

      const readResponse = await request(app)
        .put(`/api/v1/notifications/${notificationToRead.id}/read`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(readResponse.body.success).toBe(true);

      // Step 4: Verify unread count decreased
      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: mockNotifications.map((notif, index) => ({
          ...notif,
          isRead: index === 0 // First notification is read
        })),
        total: 3,
        page: 1,
        limit: 10
      });

      (notificationRepository.countUnread as jest.Mock).mockResolvedValue(2);

      const countResponse = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(countResponse.body.success).toBe(true);
      expect(countResponse.body.data.count).toBe(2);

      // Step 5: Mark all notifications as read
      (notificationRepository.markAllAsRead as jest.Mock).mockResolvedValue(3);

      const markAllResponse = await request(app)
        .put('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(markAllResponse.body.success).toBe(true);
      expect(markAllResponse.body.data.updatedCount).toBe(3);

      // Step 6: Verify all notifications are read
      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: mockNotifications.map(notif => ({
          ...notif,
          isRead: true
        })),
        total: 3,
        page: 1,
        limit: 10
      });

      (notificationRepository.countUnread as jest.Mock).mockResolvedValue(0);

      const finalResponse = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(finalResponse.body.success).toBe(true);
      expect(finalResponse.body.data.unreadCount).toBe(0);
    });

    it('should handle different notification types', async () => {
      const notificationTypes = [
        {
          type: 'like',
          title: 'Post Liked',
          message: 'Your post received a like',
          expected: true
        },
        {
          type: 'comment',
          title: 'New Comment',
          message: 'Your post received a comment',
          expected: true
        },
        {
          type: 'follow',
          title: 'New Follower',
          message: 'You have a new follower',
          expected: true
        },
        {
          type: 'mention',
          title: 'Mentioned',
          message: 'You were mentioned in a post',
          expected: true
        },
        {
          type: 'system',
          title: 'System Update',
          message: 'System maintenance scheduled',
          expected: true
        }
      ];

      for (const notifType of notificationTypes) {
        (notificationRepository.create as jest.Mock).mockResolvedValue({
          id: `notif-${notifType.type}`,
          userId: testUser.id,
          ...notifType
        });

        const response = await request(app)
          .post('/api/v1/notifications/test')
          .set('Authorization', `Bearer ${authToken}`)
          .send(notifType)
          .expect(201);

        expect(response.body.success).toBe(notifType.expected);
        if (notifType.expected) {
          expect(response.body.data.type).toBe(notifType.type);
        }
      }
    });

    it('should respect user notification preferences', async () => {
      // User with disabled notifications
      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        notificationSettings: {
          email: false,
          push: false,
          inApp: false
        }
      });

      const mockNotification = {
        id: 'disabled-notif',
        userId: testUser.id,
        type: 'like',
        title: 'Like Notification',
        message: 'This should not be delivered'
      };

      (notificationRepository.create as jest.Mock).mockResolvedValue(null); // Should not create

      const response = await request(app)
        .post('/api/v1/notifications/test')
        .set('Authorization', `Bearer ${authToken}`)
        .send(mockNotification)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('notifications disabled');
    });
  });

  describe('Notification Preferences', () => {
    const testUser = {
      id: 'prefs-user-123',
      email: 'prefs@example.com',
      firstName: 'Preferences',
      lastName: 'User',
      isActive: true,
      isVerified: true,
      notificationSettings: {
        email: true,
        push: true,
        inApp: true,
        types: {
          likes: true,
          comments: true,
          follows: false, // Disabled follows
          mentions: true,
          system: false  // Disabled system
        }
      }
    };

    const authToken = 'prefs-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should respect granular notification preferences', async () => {
      // Test allowed notification types
      const allowedTypes = ['like', 'comment', 'mention'];
      for (const type of allowedTypes) {
        (notificationRepository.create as jest.Mock).mockResolvedValue({
          id: `allowed-${type}`,
          userId: testUser.id,
          type,
          title: `${type} Notification`,
          message: 'This should be delivered'
        });

        const response = await request(app)
          .post('/api/v1/notifications/test')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            type,
            title: `${type} Notification`,
            message: 'Test message'
          })
          .expect(201);

        expect(response.body.success).toBe(true);
      }

      // Test disabled notification types
      const disabledTypes = ['follow', 'system'];
      for (const type of disabledTypes) {
        (notificationRepository.create as jest.Mock).mockResolvedValue(null);

        const response = await request(app)
          .post('/api/v1/notifications/test')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            type,
            title: `${type} Notification`,
            message: 'This should not be delivered'
          })
          .expect(400);

        expect(response.body.success).toBe(false);
      }
    });

    it('should allow users to update notification preferences', async () => {
      const updatedPreferences = {
        email: false, // Disable email
        push: true,
        inApp: true,
        types: {
          likes: true,
          comments: false, // Disable comments
          follows: true,   // Enable follows
          mentions: true,
          system: false
        }
      };

      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        notificationSettings: updatedPreferences,
        save: jest.fn().mockResolvedValue(true)
      });

      const response = await request(app)
        .put('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedPreferences)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.preferences.email).toBe(false);
      expect(response.body.data.preferences.types.comments).toBe(false);
      expect(response.body.data.preferences.types.follows).toBe(true);
    });

    it('should validate notification preference updates', async () => {
      const invalidPreferences = {
        email: 'not-a-boolean', // Invalid type
        types: {
          invalidType: true // Unknown type
        }
      };

      const response = await request(app)
        .put('/api/v1/notifications/preferences')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidPreferences)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation failed');
    });
  });

  describe('Notification Delivery Channels', () => {
    const testUser = {
      id: 'channel-user-123',
      email: 'channel@example.com',
      firstName: 'Channel',
      lastName: 'User',
      isActive: true,
      isVerified: true,
      notificationSettings: {
        email: true,
        push: true,
        inApp: true,
        channels: {
          web: true,
          mobile: true,
          email: true,
          sms: false
        }
      }
    };

    const authToken = 'channel-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should deliver notifications through multiple channels', async () => {
      const testNotification = {
        type: 'system',
        title: 'Multi-channel Test',
        message: 'This should go to all enabled channels',
        channels: ['web', 'mobile', 'email'] // Should respect user preferences
      };

      (notificationRepository.create as jest.Mock).mockResolvedValue({
        id: 'multi-channel-notif',
        userId: testUser.id,
        ...testNotification
      });

      const response = await request(app)
        .post('/api/v1/notifications/test-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testNotification)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.channels).toEqual(
        expect.arrayContaining(['web', 'mobile', 'email'])
      );
      expect(response.body.data.channels).not.toContain('sms');
    });

    it('should handle channel-specific delivery failures', async () => {
      const testNotification = {
        type: 'system',
        title: 'Failed Channel Test',
        message: 'This should handle delivery failures',
        channels: ['email', 'push']
      };

      // Simulate email delivery failure
      (notificationRepository.create as jest.Mock).mockResolvedValue({
        id: 'failed-channel-notif',
        userId: testUser.id,
        ...testNotification,
        deliveryStatus: {
          web: 'delivered',
          email: 'failed',
          push: 'delivered'
        }
      });

      const response = await request(app)
        .post('/api/v1/notifications/test-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(testNotification)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.deliveryStatus.email).toBe('failed');
    });

    it('should provide delivery status for notifications', async () => {
      const notificationId = 'status-notif-123';
      
      (notificationRepository.findById as jest.Mock).mockResolvedValue({
        id: notificationId,
        userId: testUser.id,
        type: 'system',
        title: 'Delivery Status Test',
        message: 'Check delivery status',
        deliveryStatus: {
          web: 'delivered',
          email: 'pending',
          push: 'failed'
        }
      });

      const response = await request(app)
        .get(`/api/v1/notifications/${notificationId}/delivery-status`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status.web).toBe('delivered');
      expect(response.body.data.status.email).toBe('pending');
      expect(response.body.data.status.push).toBe('failed');
    });
  });
});