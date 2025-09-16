import { body, param } from 'express-validator';

export const adIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ad ID')
];

export const createAdValidator = [
  body('title')
    .isString()
    .notEmpty()
    .isLength({ max: 100 })
    .withMessage('Title is required and must be less than 100 characters'),
  body('description')
    .isString()
    .notEmpty()
    .isLength({ max: 500 })
    .withMessage('Description is required and must be less than 500 characters'),
  body('type')
    .isIn(['IMAGE', 'VIDEO', 'CAROUSEL', 'TEXT'])
    .withMessage('Invalid ad type'),
  body('media')
    .isObject()
    .withMessage('Media is required'),
  body('destinationUrl')
    .isURL()
    .withMessage('Destination URL must be a valid URL'),
  body('targeting')
    .isObject()
    .withMessage('Targeting is required'),
  body('budget.total')
    .isFloat({ min: 1 })
    .withMessage('Total budget must be at least 1'),
  body('budget.daily')
    .isFloat({ min: 0.1 })
    .withMessage('Daily budget must be at least 0.1'),
  body('budget.currency')
    .isIn(['USD', 'EUR', 'GBP', 'INR'])
    .withMessage('Invalid currency'),
  body('schedule.startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date')
];

export const updateAdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ad ID'),
  body('title')
    .optional()
    .isString()
    .isLength({ max: 100 })
    .withMessage('Title must be less than 100 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  body('destinationUrl')
    .optional()
    .isURL()
    .withMessage('Destination URL must be a valid URL')
];

export const approveAdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ad ID'),
  body('notes')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Notes must be less than 1000 characters')
];

export const rejectAdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ad ID'),
  body('reason')
    .isString()
    .notEmpty()
    .isLength({ max: 1000 })
    .withMessage('Reason is required and must be less than 1000 characters')
];

export const recordConversionValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ad ID'),
  body('revenue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Revenue must be a positive number')
];

export const targetingValidator = [
  body('ageRange.min')
    .optional()
    .isInt({ min: 13, max: 100 })
    .withMessage('Minimum age must be between 13 and 100'),
  body('ageRange.max')
    .optional()
    .isInt({ min: 13, max: 100 })
    .withMessage('Maximum age must be between 13 and 100'),
  body('genders')
    .optional()
    .isArray()
    .withMessage('Genders must be an array'),
  body('genders.*')
    .isIn(['male', 'female', 'other'])
    .withMessage('Invalid gender'),
  body('locations')
    .optional()
    .isArray()
    .withMessage('Locations must be an array'),
  body('interests')
    .optional()
    .isArray()
    .withMessage('Interests must be an array'),
  body('behaviors')
    .optional()
    .isArray()
    .withMessage('Behaviors must be an array')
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