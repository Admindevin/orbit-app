import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { notificationRepository } from '../../modules/v1/notifications/notification.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/notifications/notification.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../utils/crypto.util');

describe('Notification Integration Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/notifications', () => {
    it('should get user notifications successfully', async () => {
      const userId = 'user-123';
      const mockNotifications = [
        { id: 'notif-1', userId, title: 'Notification 1' },
        { id: 'notif-2', userId, title: 'Notification 2' }
      ];

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: mockNotifications,
        total: 2,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', 'Bearer valid_token')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.notifications).toHaveLength(2);
    });

    it('should handle empty notifications', async () => {
      const userId = 'user-123';

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.findByUserId as jest.Mock).mockResolvedValue({
        notifications: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', 'Bearer valid_token')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.notifications).toHaveLength(0);
    });
  });

  describe('PUT /api/v1/notifications/:id/read', () => {
    it('should mark notification as read successfully', async () => {
      const userId = 'user-123';
      const notificationId = 'notif-123';

      const mockNotification = {
        id: notificationId,
        userId,
        isRead: false,
        save: jest.fn().mockResolvedValue(true)
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.findById as jest.Mock).mockResolvedValue(mockNotification);

      const response = await request(app)
        .put(`/api/v1/notifications/${notificationId}/read`)
        .set('Authorization', 'Bearer valid_token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockNotification.isRead).toBe(true);
    });

    it('should return 404 for non-existent notification', async () => {
      const userId = 'user-123';
      const notificationId = 'non-existent-notif';

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .put(`/api/v1/notifications/${notificationId}/read`)
        .set('Authorization', 'Bearer valid_token')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('PUT /api/v1/notifications/read-all', () => {
    it('should mark all notifications as read successfully', async () => {
      const userId = 'user-123';

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.markAllAsRead as jest.Mock).mockResolvedValue(5);

      const response = await request(app)
        .put('/api/v1/notifications/read-all')
        .set('Authorization', 'Bearer valid_token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.updatedCount).toBe(5);
    });

    it('should handle mark all as read errors', async () => {
      const userId = 'user-123';

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (notificationRepository.markAllAsRead as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const response = await request(app)
        .put('/api/v1/notifications/read-all')
        .set('Authorization', 'Bearer valid_token')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Failed');
    });
  });
});