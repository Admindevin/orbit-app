import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';
import { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } from '../constants/app.constants';

export const createCommentSchema = yup.object().shape({
  content: yup
    .string()
    .required('Comment content is required')
    .min(1, 'Comment must be at least 1 character')
    .max(1000, 'Comment must be at most 1000 characters')
    .test('not-empty', 'Comment cannot be only whitespace', value => 
      value ? value.trim().length > 0 : false
    ),
  postId: yup.string().required('Post ID is required'),
  parentId: yup.string().optional().nullable(),
  media: yup
    .mixed()
    .test('file-count', 'Maximum 1 file allowed', (file: any) => 
      !file || (file instanceof File)
    )
    .test('file-size', 'File too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_FILE_SIZE;
    })
    .test('file-type', 'Invalid file type', (file: any) => {
      if (!file) return true;
      return ALLOWED_FILE_TYPES.includes(file.type);
    })
    .optional(),
});

export const updateCommentSchema = yup.object().shape({
  content: yup
    .string()
    .required('Comment content is required')
    .min(1, 'Comment must be at least 1 character')
    .max(1000, 'Comment must be at most 1000 characters')
    .test('not-empty', 'Comment cannot be only whitespace', value => 
      value ? value.trim().length > 0 : false
    ),
  media: yup
    .mixed()
    .test('file-count', 'Maximum 1 file allowed', (file: any) => 
      !file || (file instanceof File)
    )
    .test('file-size', 'File too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_FILE_SIZE;
    })
    .test('file-type', 'Invalid file type', (file: any) => {
      if (!file) return true;
      return ALLOWED_FILE_TYPES.includes(file.type);
    })
    .optional(),
});

export const likeCommentSchema = yup.object().shape({
  commentId: yup.string().required('Comment ID is required'),
});

export const reportCommentSchema = yup.object().shape({
  commentId: yup.string().required('Comment ID is required'),
  reason: yup
    .string()
    .required('Reason is required')
    .oneOf(
      ['spam', 'harassment', 'inappropriate', 'false_info', 'other'],
      'Invalid reason'
    ),
  description: yup
    .string()
    .max(500, 'Description must be at most 500 characters')
    .optional(),
});

export const commentFilterSchema = yup.object().shape({
  postId: yup.string().optional(),
  authorId: yup.string().optional(),
  parentId: yup.string().optional().nullable(),
  sortBy: yup
    .string()
    .oneOf(['createdAt', 'likesCount', 'relevance'], 'Invalid sort field')
    .optional(),
  sortOrder: yup
    .string()
    .oneOf(['asc', 'desc'], 'Invalid sort order')
    .optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
  hasMedia: yup.boolean().optional(),
});

export const commentThreadSchema = yup.object().shape({
  commentId: yup.string().required('Comment ID is required'),
  depth: yup.number().min(1).max(10).default(3),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(50).default(20),
});

export const commentReactionSchema = yup.object().shape({
  commentId: yup.string().required('Comment ID is required'),
  emoji: yup
    .string()
    .required('Emoji is required')
    .max(10, 'Emoji must be at most 10 characters')
    .matches(/^[\p{Emoji}]$/u, 'Invalid emoji'),
});

export const commentSearchSchema = yup.object().shape({
  query: yup.string().required('Search query is required').max(100, 'Search query must be at most 100 characters'),
  postId: yup.string().optional(),
  authorId: yup.string().optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
});

export const commentExportSchema = yup.object().shape({
  postId: yup.string().optional(),
  authorId: yup.string().optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  format: yup
    .string()
    .oneOf(['json', 'csv', 'pdf'], 'Invalid format')
    .default('json'),
  includeReplies: yup.boolean().default(true),
});