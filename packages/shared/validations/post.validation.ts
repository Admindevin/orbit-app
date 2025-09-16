import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';
import { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } from '../constants/app.constants';

export const createPostSchema = yup.object().shape({
  content: yup
    .string()
    .required('Content is required')
    .min(1, 'Content must be at least 1 character')
    .max(5000, 'Content must be at most 5000 characters')
    .test('not-empty', 'Content cannot be only whitespace', value => 
      value ? value.trim().length > 0 : false
    ),
  media: yup
    .mixed()
    .test('file-count', 'Maximum 10 files allowed', (files: any) => 
      !files || files.length <= 10
    )
    .test('file-size', 'File too large', (files: any) => {
      if (!files) return true;
      return Array.from(files).every((file: any) => file.size <= MAX_FILE_SIZE);
    })
    .test('file-type', 'Invalid file type', (files: any) => {
      if (!files) return true;
      return Array.from(files).every((file: any) => 
        ALLOWED_FILE_TYPES.includes(file.type)
      );
    })
    .optional(),
  tags: yup
    .array()
    .of(
      yup.string()
        .min(1, 'Tag must be at least 1 character')
        .max(20, 'Tag must be at most 20 characters')
        .matches(/^[a-zA-Z0-9_]+$/, 'Tag can only contain letters, numbers, and underscores')
    )
    .max(10, 'Maximum 10 tags allowed')
    .optional(),
  mentions: yup
    .array()
    .of(
      yup.string()
        .email('Invalid email format')
        .test('is-email', 'Invalid email format', value => 
          ValidatorUtil.isEmail(value || '')
        )
    )
    .max(10, 'Maximum 10 mentions allowed')
    .optional(),
  privacy: yup
    .string()
    .oneOf(['public', 'friends', 'only_me'], 'Invalid privacy setting')
    .default('public'),
  location: yup
    .object()
    .shape({
      name: yup.string().required('Location name is required'),
      address: yup.string().optional(),
      lat: yup.number().min(-90).max(90).required('Latitude is required'),
      lng: yup.number().min(-180).max(180).required('Longitude is required'),
      placeId: yup.string().optional(),
    })
    .optional()
    .nullable(),
  allowComments: yup.boolean().default(true),
  allowSharing: yup.boolean().default(true),
  scheduledAt: yup
    .date()
    .min(new Date(), 'Scheduled time cannot be in the past')
    .test('not-too-far', 'Cannot schedule more than 30 days in advance', value => {
      if (!value) return true;
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 30);
      return value <= maxDate;
    })
    .optional()
    .nullable(),
});

export const updatePostSchema = yup.object().shape({
  content: yup
    .string()
    .min(1, 'Content must be at least 1 character')
    .max(5000, 'Content must be at most 5000 characters')
    .test('not-empty', 'Content cannot be only whitespace', value => 
      value ? value.trim().length > 0 : true
    )
    .optional(),
  tags: yup
    .array()
    .of(
      yup.string()
        .min(1, 'Tag must be at least 1 character')
        .max(20, 'Tag must be at most 20 characters')
        .matches(/^[a-zA-Z0-9_]+$/, 'Tag can only contain letters, numbers, and underscores')
    )
    .max(10, 'Maximum 10 tags allowed')
    .optional(),
  mentions: yup
    .array()
    .of(
      yup.string()
        .email('Invalid email format')
        .test('is-email', 'Invalid email format', value => 
          ValidatorUtil.isEmail(value || '')
        )
    )
    .max(10, 'Maximum 10 mentions allowed')
    .optional(),
  privacy: yup
    .string()
    .oneOf(['public', 'friends', 'only_me'], 'Invalid privacy setting')
    .optional(),
  location: yup
    .object()
    .shape({
      name: yup.string().required('Location name is required'),
      address: yup.string().optional(),
      lat: yup.number().min(-90).max(90).required('Latitude is required'),
      lng: yup.number().min(-180).max(180).required('Longitude is required'),
      placeId: yup.string().optional(),
    })
    .optional()
    .nullable(),
  allowComments: yup.boolean().optional(),
  allowSharing: yup.boolean().optional(),
});

export const postFilterSchema = yup.object().shape({
  authorId: yup.string().optional(),
  tags: yup.array().of(yup.string()).optional(),
  privacy: yup
    .string()
    .oneOf(['public', 'friends', 'only_me'], 'Invalid privacy setting')
    .optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  sortBy: yup
    .string()
    .oneOf(['createdAt', 'likesCount', 'commentsCount', 'viewsCount', 'updatedAt'], 'Invalid sort field')
    .optional(),
  sortOrder: yup
    .string()
    .oneOf(['asc', 'desc'], 'Invalid sort order')
    .optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
  search: yup.string().max(100, 'Search query must be at most 100 characters').optional(),
  followingOnly: yup.boolean().optional(),
  trending: yup.boolean().optional(),
});

export const likePostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
});

export const commentPostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
  content: yup
    .string()
    .required('Comment content is required')
    .min(1, 'Comment must be at least 1 character')
    .max(1000, 'Comment must be at most 1000 characters')
    .test('not-empty', 'Comment cannot be only whitespace', value => 
      value ? value.trim().length > 0 : false
    ),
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

export const sharePostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
  message: yup
    .string()
    .max(200, 'Share message must be at most 200 characters')
    .optional(),
  privacy: yup
    .string()
    .oneOf(['public', 'friends', 'only_me'], 'Invalid privacy setting')
    .default('public'),
});

export const reportPostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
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

export const mediaUploadSchema = yup.object().shape({
  file: yup
    .mixed()
    .required('File is required')
    .test('file-size', 'File too large', (file: any) => 
      file.size <= MAX_FILE_SIZE
    )
    .test('file-type', 'Invalid file type', (file: any) => 
      ALLOWED_FILE_TYPES.includes(file.type)
    ),
  caption: yup.string().max(200, 'Caption must be at most 200 characters').optional(),
  altText: yup.string().max(100, 'Alt text must be at most 100 characters').optional(),
});

export const pinPostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
});

export const schedulePostSchema = yup.object().shape({
  postId: yup.string().required('Post ID is required'),
  scheduledAt: yup
    .date()
    .required('Scheduled time is required')
    .min(new Date(), 'Scheduled time cannot be in the past')
    .test('not-too-far', 'Cannot schedule more than 30 days in advance', value => {
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 30);
      return value <= maxDate;
    }),
});

export const postDraftSchema = yup.object().shape({
  content: yup
    .string()
    .min(1, 'Content must be at least 1 character')
    .max(5000, 'Content must be at most 5000 characters')
    .test('not-empty', 'Content cannot be only whitespace', value => 
      value ? value.trim().length > 0 : true
    )
    .optional(),
  media: yup
    .array()
    .of(
      yup.object().shape({
        id: yup.string().required(),
        type: yup.string().required(),
        url: yup.string().required(),
      })
    )
    .max(10, 'Maximum 10 files allowed')
    .optional(),
  tags: yup
    .array()
    .of(
      yup.string()
        .min(1, 'Tag must be at least 1 character')
        .max(20, 'Tag must be at most 20 characters')
        .matches(/^[a-zA-Z0-9_]+$/, 'Tag can only contain letters, numbers, and underscores')
    )
    .max(10, 'Maximum 10 tags allowed')
    .optional(),
  mentions: yup
    .array()
    .of(
      yup.string()
        .email('Invalid email format')
        .test('is-email', 'Invalid email format', value => 
          ValidatorUtil.isEmail(value || '')
        )
    )
    .max(10, 'Maximum 10 mentions allowed')
    .optional(),
  privacy: yup
    .string()
    .oneOf(['public', 'friends', 'only_me'], 'Invalid privacy setting')
    .default('public'),
});