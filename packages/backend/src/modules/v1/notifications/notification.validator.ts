import { body, param } from 'express-validator';

export const notificationIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid notification ID')
];

export const typeValidator = [
  param('type')
    .isIn(['LIKE', 'COMMENT', 'FOLLOW', 'MENTION', 'SHARE', 'POST_APPROVAL', 'SYSTEM', 'MESSAGE', 'EVENT', 'ANNOUNCEMENT'])
    .withMessage('Invalid notification type')
];

export const createSystemNotificationValidator = [
  body('userId')
    .isMongoId()
    .withMessage('Invalid user ID'),
  body('title')
    .isString()
    .notEmpty()
    .isLength({ max: 200 })
    .withMessage('Title is required and must be less than 200 characters'),
  body('message')
    .isString()
    .notEmpty()
    .isLength({ max: 500 })
    .withMessage('Message is required and must be less than 500 characters'),
  body('data')
    .optional()
    .isObject()
    .withMessage('Data must be an object')
];

export const createAnnouncementValidator = [
  body('userIds')
    .isArray()
    .withMessage('User IDs must be an array'),
  body('userIds.*')
    .isMongoId()
    .withMessage('Invalid user ID in array'),
  body('title')
    .isString()
    .notEmpty()
    .isLength({ max: 200 })
    .withMessage('Title is required and must be less than 200 characters'),
  body('message')
    .isString()
    .notEmpty()
    .isLength({ max: 500 })
    .withMessage('Message is required and must be less than 500 characters'),
  body('data')
    .optional()
    .isObject()
    .withMessage('Data must be an object')
];

export const paginationValidator = [
  param('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  param('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];