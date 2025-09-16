import { Request, Response } from 'express';
import { notificationService } from './notification.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class NotificationController {
  getNotifications = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const notifications = await notificationService.getUserNotifications(userId, page, limit);
    ApiResponse.success(res, 'Notifications retrieved successfully', { notifications });
  });

  getUnreadNotifications = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const notifications = await notificationService.getUnreadNotifications(userId, page, limit);
    ApiResponse.success(res, 'Unread notifications retrieved successfully', { notifications });
  });

  getNotification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const notification = await notificationService.getNotificationById(id);
    ApiResponse.success(res, 'Notification retrieved successfully', { notification });
  });

  markAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const notification = await notificationService.markAsRead(id);
    ApiResponse.success(res, 'Notification marked as read', { notification });
  });

  markAllAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const count = await notificationService.markAllAsRead(userId);
    ApiResponse.success(res, 'All notifications marked as read', { count });
  });

  markAsArchived = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const notification = await notificationService.markAsArchived(id);
    ApiResponse.success(res, 'Notification archived', { notification });
  });

  deleteNotification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const deleted = await notificationService.deleteNotification(id);
    ApiResponse.success(res, 'Notification deleted successfully', { deleted });
  });

  getUnreadCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const count = await notificationService.getUnreadCount(userId);
    ApiResponse.success(res, 'Unread count retrieved', { count });
  });

  getStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const stats = await notificationService.getStats(userId);
    ApiResponse.success(res, 'Notification stats retrieved', { stats });
  });

  getNotificationsByType = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { type } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const notifications = await notificationService.getNotificationsByType(userId, type as any, page, limit);
    ApiResponse.success(res, 'Notifications by type retrieved', { notifications });
  });

  createSystemNotification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { userId, title, message, data } = req.body;
    
    const notification = await notificationService.createSystemNotification(userId, title, message, data);
    ApiResponse.success(res, 'System notification created', { notification }, 201);
  });

  createAnnouncement = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { userIds, title, message, data } = req.body;
    
    if (!Array.isArray(userIds)) {
      throw new Error('userIds must be an array');
    }

    const count = await notificationService.createAnnouncementNotification(userIds, title, message, data);
    ApiResponse.success(res, 'Announcement notifications created', { count }, 201);
  });
}

export const notificationController = new NotificationController();