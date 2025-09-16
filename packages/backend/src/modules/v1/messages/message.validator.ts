import { body, param } from 'express-validator';

export const messageIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid message ID')
];

export const conversationIdValidator = [
  param('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID')
];

export const createMessageValidator = [
  body('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID'),
  body('type')
    .isIn(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'LOCATION', 'EVENT'])
    .withMessage('Invalid message type'),
  body('content')
    .optional()
    .isString()
    .isLength({ max: 2000 })
    .withMessage('Content must be less than 2000 characters'),
  body('media')
    .optional()
    .isObject()
    .withMessage('Media must be an object'),
  body('replyTo')
    .optional()
    .isMongoId()
    .withMessage('Invalid reply message ID'),
  body('mentions')
    .optional()
    .isArray()
    .withMessage('Mentions must be an array'),
  body('mentions.*')
    .isMongoId()
    .withMessage('Invalid user ID in mentions'),
  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Invalid expiration date')
];

export const updateMessageValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid message ID'),
  body('content')
    .isString()
    .isLength({ max: 2000 })
    .withMessage('Content must be less than 2000 characters')
];

export const reactionValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid message ID'),
  body('emoji')
    .isString()
    .notEmpty()
    .isLength({ max: 10 })
    .withMessage('Emoji is required and must be less than 10 characters')
];

export const searchValidator = [
  param('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID'),
  param('q')
    .isString()
    .notEmpty()
    .isLength({ max: 100 })
    .withMessage('Search query is required and must be less than 100 characters')
];

export const sendTextMessageValidator = [
  body('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID'),
  body('content')
    .isString()
    .notEmpty()
    .isLength({ max: 2000 })
    .withMessage('Content is required and must be less than 2000 characters')
];

export const sendMediaMessageValidator = [
  body('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID'),
  body('type')
    .isIn(['IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'LOCATION'])
    .withMessage('Invalid media type'),
  body('media')
    .isObject()
    .withMessage('Media is required')
];

export const sendReplyMessageValidator = [
  body('conversationId')
    .isMongoId()
    .withMessage('Invalid conversation ID'),
  body('content')
    .isString()
    .notEmpty()
    .isLength({ max: 2000 })
    .withMessage('Content is required and must be less than 2000 characters'),
  body('replyTo')
    .isMongoId()
    .withMessage('Invalid reply message ID')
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