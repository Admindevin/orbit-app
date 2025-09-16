import { Router } from 'express';
import { notificationController } from './notification.controller';
import { 
  notificationIdValidator, 
  typeValidator, 
  createSystemNotificationValidator,
  createAnnouncementValidator,
  paginationValidator
} from './notification.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes (none for notifications)

// Protected routes
router.use(authenticate);

router.get('/', validate(paginationValidator), notificationController.getNotifications);
router.get('/unread', validate(paginationValidator), notificationController.getUnreadNotifications);
router.get('/stats', notificationController.getStats);
router.get('/unread-count', notificationController.getUnreadCount);
router.get('/type/:type', validate([typeValidator, ...paginationValidator]), notificationController.getNotificationsByType);
router.get('/:id', validate(notificationIdValidator), notificationController.getNotification);

router.post('/:id/read', validate(notificationIdValidator), notificationController.markAsRead);
router.post('/read-all', notificationController.markAllAsRead);
router.post('/:id/archive', validate(notificationIdValidator), notificationController.markAsArchived);
router.post('/system', validate(createSystemNotificationValidator), notificationController.createSystemNotification);
router.post('/announcement', validate(createAnnouncementValidator), notificationController.createAnnouncement);

router.delete('/:id', validate(notificationIdValidator), notificationController.deleteNotification);

export default router;