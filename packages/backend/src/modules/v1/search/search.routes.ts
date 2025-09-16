import { Router } from 'express';
import { searchController } from './search.controller';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';
import { query } from 'express-validator';

const router = Router();

// Validation rules
const searchValidator = [
  query('q')
    .isString()
    .notEmpty()
    .isLength({ max: 100 })
    .withMessage('Search query is required and must be less than 100 characters'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const autocompleteValidator = [
  query('q')
    .isString()
    .notEmpty()
    .isLength({ max: 50 })
    .withMessage('Query is required and must be less than 50 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Limit must be between 1 and 20')
];

const suggestionsValidator = [
  query('q')
    .isString()
    .notEmpty()
    .isLength({ max: 50 })
    .withMessage('Query is required and must be less than 50 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Limit must be between 1 and 10')
];

// Public routes
router.get('/public/search', validate(searchValidator), searchController.search);
router.get('/public/autocomplete', validate(autocompleteValidator), searchController.autocomplete);
router.get('/public/suggestions', validate(suggestionsValidator), searchController.getSuggestions);
router.get('/public/trending', searchController.getTrending);
router.get('/public/posts', validate(searchValidator), searchController.searchPosts);
router.get('/public/users', validate(searchValidator), searchController.searchUsers);
router.get('/public/hashtags', validate(searchValidator), searchController.searchHashtags);

// Protected routes
router.use(authenticate);
router.get('/history', searchController.getHistory);
router.delete('/history', searchController.clearHistory);

// Additional authenticated search endpoints
router.get('/search', validate(searchValidator), searchController.search);
router.get('/autocomplete', validate(autocompleteValidator), searchController.autocomplete);
router.get('/suggestions', validate(suggestionsValidator), searchController.getSuggestions);
router.get('/posts', validate(searchValidator), searchController.searchPosts);
router.get('/users', validate(searchValidator), searchController.searchUsers);
router.get('/hashtags', validate(searchValidator), searchController.searchHashtags);

export default router;