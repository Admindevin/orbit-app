import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';
import { MAX_IMAGE_SIZE, ALLOWED_IMAGE_TYPES } from '../constants/app.constants';

export const createAdSchema = yup.object().shape({
  title: yup
    .string()
    .required('Title is required')
    .min(1, 'Title must be at least 1 character')
    .max(100, 'Title must be at most 100 characters'),
  description: yup
    .string()
    .required('Description is required')
    .min(1, 'Description must be at least 1 character')
    .max(500, 'Description must be at most 500 characters'),
  image: yup
    .mixed()
    .required('Image is required')
    .test('file-size', 'Image too large', (file: any) => 
      file.size <= MAX_IMAGE_SIZE
    )
    .test('file-type', 'Invalid image type', (file: any) => 
      ALLOWED_IMAGE_TYPES.includes(file.type)
    ),
  url: yup
    .string()
    .required('URL is required')
    .url('Invalid URL format')
    .test('is-url', 'Invalid URL format', value => 
      ValidatorUtil.isURL(value || '')
    ),
  type: yup
    .string()
    .required('Ad type is required')
    .oneOf(['banner', 'interstitial', 'rewarded', 'native', 'video', 'carousel'], 'Invalid ad type'),
  placement: yup
    .string()
    .required('Placement is required')
    .oneOf(['home', 'feed', 'profile', 'search', 'sidebar', 'story', 'comment'], 'Invalid placement'),
  target: yup.object().shape({
    ageRange: yup
      .array()
      .of(yup.number().min(13).max(100))
      .length(2, 'Age range must have 2 values')
      .optional()
      .test('age-range', 'Invalid age range', value => {
        if (!value) return true;
        const [min, max] = value;
        return min <= max && min >= 13 && max <= 100;
      }),
    genders: yup
      .array()
      .of(yup.string().oneOf(['male', 'female', 'other', 'all'], 'Invalid gender'))
      .optional(),
    locations: yup.array().of(yup.string()).optional(),
    interests: yup.array().of(yup.string()).optional(),
    behaviors: yup.array().of(yup.string()).optional(),
    devices: yup
      .array()
      .of(yup.string().oneOf(['mobile', 'tablet', 'desktop', 'all'], 'Invalid device type'))
      .optional(),
    os: yup.array().of(yup.string()).optional(),
    languages: yup.array().of(yup.string()).optional(),
    customAudiences: yup.array().of(yup.string()).optional(),
    excludedAudiences: yup.array().of(yup.string()).optional(),
    keywords: yup.array().of(yup.string()).optional(),
    connections: yup
      .string()
      .oneOf(['include', 'exclude'], 'Invalid connections value')
      .optional(),
  }).optional(),
  budget: yup
    .number()
    .required('Budget is required')
    .min(1, 'Budget must be at least 1')
    .max(1000000, 'Budget must be at most 1,000,000'),
  startDate: yup
    .date()
    .required('Start date is required')
    .min(new Date(), 'Start date cannot be in the past'),
  endDate: yup
    .date()
    .required('End date is required')
    .min(yup.ref('startDate'), 'End date must be after start date')
    .test('not-too-long', 'Campaign cannot be longer than 365 days', function(value) {
      const { startDate } = this.parent;
      if (!startDate || !value) return true;
      const diff = value.getTime() - startDate.getTime();
      return diff <= 365 * 24 * 60 * 60 * 1000;
    }),
  metadata: yup.object().optional(),
});

export const updateAdSchema = yup.object().shape({
  title: yup
    .string()
    .min(1, 'Title must be at least 1 character')
    .max(100, 'Title must be at most 100 characters')
    .optional(),
  description: yup
    .string()
    .min(1, 'Description must be at least 1 character')
    .max(500, 'Description must be at most 500 characters')
    .optional(),
  image: yup
    .mixed()
    .test('file-size', 'Image too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_IMAGE_SIZE;
    })
    .test('file-type', 'Invalid image type', (file: any) => {
      if (!file) return true;
      return ALLOWED_IMAGE_TYPES.includes(file.type);
    })
    .optional(),
  url: yup
    .string()
    .url('Invalid URL format')
    .test('is-url', 'Invalid URL format', value => 
      !value || ValidatorUtil.isURL(value)
    )
    .optional(),
  target: yup.object().shape({
    ageRange: yup
      .array()
      .of(yup.number().min(13).max(100))
      .length(2, 'Age range must have 2 values')
      .optional()
      .test('age-range', 'Invalid age range', value => {
        if (!value) return true;
        const [min, max] = value;
        return min <= max && min >= 13 && max <= 100;
      }),
    genders: yup
      .array()
      .of(yup.string().oneOf(['male', 'female', 'other', 'all'], 'Invalid gender'))
      .optional(),
    locations: yup.array().of(yup.string()).optional(),
    interests: yup.array().of(yup.string()).optional(),
    behaviors: yup.array().of(yup.string()).optional(),
    devices: yup
      .array()
      .of(yup.string().oneOf(['mobile', 'tablet', 'desktop', 'all'], 'Invalid device type'))
      .optional(),
    os: yup.array().of(yup.string()).optional(),
    languages: yup.array().of(yup.string()).optional(),
    customAudiences: yup.array().of(yup.string()).optional(),
    excludedAudiences: yup.array().of(yup.string()).optional(),
    keywords: yup.array().of(yup.string()).optional(),
    connections: yup
      .string()
      .oneOf(['include', 'exclude'], 'Invalid connections value')
      .optional(),
  }).optional(),
  budget: yup
    .number()
    .min(1, 'Budget must be at least 1')
    .max(1000000, 'Budget must be at most 1,000,000')
    .optional(),
  status: yup
    .string()
    .oneOf(
      ['draft', 'pending', 'active', 'paused', 'completed', 'rejected', 'archived'],
      'Invalid status'
    )
    .optional(),
  metadata: yup.object().optional(),
});

export const adFilterSchema = yup.object().shape({
  type: yup
    .string()
    .oneOf(['banner', 'interstitial', 'rewarded', 'native', 'video', 'carousel'], 'Invalid ad type')
    .optional(),
  placement: yup
    .string()
    .oneOf(['home', 'feed', 'profile', 'search', 'sidebar', 'story', 'comment'], 'Invalid placement')
    .optional(),
  status: yup
    .string()
    .oneOf(
      ['draft', 'pending', 'active', 'paused', 'completed', 'rejected', 'archived'],
      'Invalid status'
    )
    .optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
  search: yup.string().max(100, 'Search query must be at most 100 characters').optional(),
  sortBy: yup
    .string()
    .oneOf(['createdAt', 'updatedAt', 'spend', 'impressions', 'clicks', 'ctr'], 'Invalid sort field')
    .optional(),
  sortOrder: yup
    .string()
    .oneOf(['asc', 'desc'], 'Invalid sort order')
    .optional(),
});

export const reportAdSchema = yup.object().shape({
  adId: yup.string().required('Ad ID is required'),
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

export const trackAdSchema = yup.object().shape({
  adId: yup.string().required('Ad ID is required'),
  type: yup
    .string()
    .required('Event type is required')
    .oneOf(['impression', 'click', 'conversion'], 'Invalid event type'),
  metadata: yup.object().optional(),
});

export const adCampaignSchema = yup.object().shape({
  name: yup
    .string()
    .required('Campaign name is required')
    .min(1, 'Campaign name must be at least 1 character')
    .max(100, 'Campaign name must be at most 100 characters'),
  description: yup
    .string()
    .max(500, 'Description must be at most 500 characters')
    .optional(),
  ads: yup.array().of(yup.string()).optional(),
  budget: yup
    .number()
    .required('Budget is required')
    .min(1, 'Budget must be at least 1')
    .max(1000000, 'Budget must be at most 1,000,000'),
  target: yup.object().shape({
    ageRange: yup
      .array()
      .of(yup.number().min(13).max(100))
      .length(2, 'Age range must have 2 values')
      .optional()
      .test('age-range', 'Invalid age range', value => {
        if (!value) return true;
        const [min, max] = value;
        return min <= max && min >= 13 && max <= 100;
      }),
    genders: yup
      .array()
      .of(yup.string().oneOf(['male', 'female', 'other', 'all'], 'Invalid gender'))
      .optional(),
    locations: yup.array().of(yup.string()).optional(),
    interests: yup.array().of(yup.string()).optional(),
    behaviors: yup.array().of(yup.string()).optional(),
    devices: yup
      .array()
      .of(yup.string().oneOf(['mobile', 'tablet', 'desktop', 'all'], 'Invalid device type'))
      .optional(),
    os: yup.array().of(yup.string()).optional(),
    languages: yup.array().of(yup.string()).optional(),
    customAudiences: yup.array().of(yup.string()).optional(),
    excludedAudiences: yup.array().of(yup.string()).optional(),
    keywords: yup.array().of(yup.string()).optional(),
    connections: yup
      .string()
      .oneOf(['include', 'exclude'], 'Invalid connections value')
      .optional(),
  }).optional(),
  startDate: yup
    .date()
    .required('Start date is required')
    .min(new Date(), 'Start date cannot be in the past'),
  endDate: yup
    .date()
    .required('End date is required')
    .min(yup.ref('startDate'), 'End date must be after start date')
    .test('not-too-long', 'Campaign cannot be longer than 365 days', function(value) {
      const { startDate } = this.parent;
      if (!startDate || !value) return true;
      const diff = value.getTime() - startDate.getTime();
      return diff <= 365 * 24 * 60 * 60 * 1000;
    }),
  status: yup
    .string()
    .oneOf(['active', 'paused', 'completed', 'archived'], 'Invalid status')
    .default('active'),
});

export const adCreativeSchema = yup.object().shape({
  title: yup
    .string()
    .required('Title is required')
    .min(1, 'Title must be at least 1 character')
    .max(100, 'Title must be at most 100 characters'),
  description: yup
    .string()
    .required('Description is required')
    .min(1, 'Description must be at least 1 character')
    .max(500, 'Description must be at most 500 characters'),
  images: yup.array().of(yup.string()).min(1, 'At least one image is required'),
  callToAction: yup
    .string()
    .required('Call to action is required')
    .max(50, 'Call to action must be at most 50 characters'),
  headline: yup.string().max(100, 'Headline must be at most 100 characters').optional(),
  body: yup.string().max(300, 'Body must be at most 300 characters').optional(),
  url: yup
    .string()
    .required('URL is required')
    .url('Invalid URL format')
    .test('is-url', 'Invalid URL format', value => 
      ValidatorUtil.isURL(value || '')
    ),
  format: yup
    .string()
    .oneOf(['image', 'video', 'carousel', 'collection'], 'Invalid format')
    .required(),
  aspectRatio: yup
    .string()
    .matches(/^\d+:\d+$/, 'Invalid aspect ratio format (e.g., 16:9)')
    .optional(),
});

export const adBidSchema = yup.object().shape({
  adId: yup.string().required('Ad ID is required'),
  amount: yup
    .number()
    .required('Bid amount is required')
    .min(0.01, 'Bid amount must be at least 0.01')
    .max(1000, 'Bid amount must be at most 1000'),
});