import { body, param } from 'express-validator';

export const createPostValidator = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Content must be between 1 and 2000 characters'),

  body('media')
    .optional()
    .isArray()
    .withMessage('Media must be an array'),

  body('media.*.type')
    .optional()
    .isIn(['image', 'video', 'gif'])
    .withMessage('Media type must be image, video, or gif'),

  body('media.*.url')
    .optional()
    .isURL()
    .withMessage('Media URL must be valid'),

  body('hashtags')
    .optional()
    .isArray()
    .withMessage('Hashtags must be an array'),

  body('hashtags.*')
    .isString()
    .withMessage('Hashtags must be strings')
    .isLength({ min: 1, max: 50 })
    .withMessage('Hashtags must be between 1 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Hashtags can only contain letters, numbers, and underscores'),

  body('mentions')
    .optional()
    .isArray()
    .withMessage('Mentions must be an array'),

  body('mentions.*')
    .isMongoId()
    .withMessage('Mentions must be valid user IDs'),

  body('location.name')
    .optional()
    .isString()
    .withMessage('Location name must be a string')
    .isLength({ max: 100 })
    .withMessage('Location name must be less than 100 characters'),

  body('location.coordinates')
    .optional()
    .isArray({ min: 2, max: 2 })
    .withMessage('Coordinates must be an array of 2 numbers'),

  body('location.coordinates.*')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Coordinates must be valid longitude and latitude'),

  body('privacy')
    .optional()
    .isIn(['public', 'private', 'friends'])
    .withMessage('Privacy must be public, private, or friends')
];

export const updatePostValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid post ID'),

  body('content')
    .optional()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Content must be between 1 and 2000 characters'),

  body('media')
    .optional()
    .isArray()
    .withMessage('Media must be an array'),

  body('privacy')
    .optional()
    .isIn(['public', 'private', 'friends'])
    .withMessage('Privacy must be public, private, or friends')
];

export const postIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid post ID')
];

export const hashtagValidator = [
  param('hashtag')
    .isString()
    .withMessage('Hashtag must be a string')
    .isLength({ min: 1, max: 50 })
    .withMessage('Hashtag must be between 1 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Hashtag can only contain letters, numbers, and underscores')
];

export const searchValidator = [
  param('q')
    .isString()
    .withMessage('Search query must be a string')
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters')
];

export const mediaUploadValidator = [
  body('fileType')
    .isString()
    .withMessage('File type is required')
    .matches(/^(image|video)\/(jpeg|png|gif|mp4|quicktime|x-msvideo)$/)
    .withMessage('Invalid file type. Supported types: image/jpeg, image/png, image/gif, video/mp4, video/quicktime, video/x-msvideo')
];