import { body, param } from 'express-validator';

export const createCommentValidator = [
  body('postId')
    .isMongoId()
    .withMessage('Invalid post ID'),

  body('parentCommentId')
    .optional()
    .isMongoId()
    .withMessage('Invalid parent comment ID'),

  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Content must be between 1 and 1000 characters'),

  body('media')
    .optional()
    .isObject()
    .withMessage('Media must be an object'),

  body('media.type')
    .optional()
    .isIn(['image', 'video', 'gif'])
    .withMessage('Media type must be image, video, or gif'),

  body('media.url')
    .optional()
    .isURL()
    .withMessage('Media URL must be valid'),

  body('mentions')
    .optional()
    .isArray()
    .withMessage('Mentions must be an array'),

  body('mentions.*')
    .isMongoId()
    .withMessage('Mentions must be valid user IDs')
];

export const updateCommentValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid comment ID'),

  body('content')
    .optional()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Content must be between 1 and 1000 characters'),

  body('media')
    .optional()
    .isObject()
    .withMessage('Media must be an object')
];

export const commentIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid comment ID')
];

export const postIdValidator = [
  param('postId')
    .isMongoId()
    .withMessage('Invalid post ID')
];

export const userIdValidator = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID')
];