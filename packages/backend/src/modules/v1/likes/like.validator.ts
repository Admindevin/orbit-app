import { body, param } from 'express-validator';

export const postIdValidator = [
  param('postId')
    .isMongoId()
    .withMessage('Invalid post ID')
];

export const commentIdValidator = [
  param('commentId')
    .isMongoId()
    .withMessage('Invalid comment ID')
];

export const userIdValidator = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID')
];

export const bulkPostIdsValidator = [
  body('postIds')
    .isArray()
    .withMessage('postIds must be an array'),
  body('postIds.*')
    .isMongoId()
    .withMessage('Invalid post ID in array')
];

export const bulkCommentIdsValidator = [
  body('commentIds')
    .isArray()
    .withMessage('commentIds must be an array'),
  body('commentIds.*')
    .isMongoId()
    .withMessage('Invalid comment ID in array')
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