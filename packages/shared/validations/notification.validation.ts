import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';

export const notificationFilterSchema = yup.object().shape({
  type: yup
    .string()
    .oneOf(
      ['like', 'comment', 'share', 'follow', 'mention', 'message', 'system', 
       'friend_request', 'group_invite', 'event_reminder', 'warning', 'info', 
       'success', 'error', 'achievement'],
      'Invalid notification type'
    )
    .optional(),
  read: yup.boolean().optional(),
  priority: yup
    .string()
    .oneOf(['low', 'normal', 'high', 'urgent'], 'Invalid priority')
    .optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
  search: yup.string().max(100, 'Search query must be at most 100 characters').optional(),
});

export const markNotificationReadSchema = yup.object().shape({
  notificationId: yup.string().required('Notification ID is required'),
});

export const notificationPreferencesSchema = yup.object().shape({
  email: yup.boolean().required(),
  push: yup.boolean().required(),
  sms: yup.boolean().required(),
  inApp: yup.boolean().required(),
  types: yup.object().shape({
    like: yup.boolean().required(),
    comment: yup.boolean().required(),
    share: yup.boolean().required(),
    follow: yup.boolean().required(),
    mention: yup.boolean().required(),
    message: yup.boolean().required(),
    system: yup.boolean().required(),
    friend_request: yup.boolean().required(),
    group_invite: yup.boolean().required(),
    event_reminder: yup.boolean().required(),
    warning: yup.boolean().required(),
    info: yup.boolean().required(),
    success: yup.boolean().required(),
    error: yup.boolean().required(),
    achievement: yup.boolean().required(),
  }).required(),
  quietHours: yup.object().shape({
    enabled: yup.boolean().required(),
    start: yup
      .string()
      .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)')
      .required(),
    end: yup
      .string()
      .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)')
      .required(),
    timezone: yup.string().required(),
  }).optional(),
});

export const pushSubscriptionSchema = yup.object().shape({
  endpoint: yup.string().required('Endpoint is required').url('Invalid URL format'),
  keys: yup.object().shape({
    p256dh: yup.string().required('p256dh key is required'),
    auth: yup.string().required('Auth key is required'),
  }).required(),
  expirationTime: yup.number().optional(),
});

export const createNotificationSchema = yup.object().shape({
  userId: yup.string().required('User ID is required'),
  type: yup
    .string()
    .required('Notification type is required')
    .oneOf(
      ['like', 'comment', 'share', 'follow', 'mention', 'message', 'system', 
       'friend_request', 'group_invite', 'event_reminder', 'warning', 'info', 
       'success', 'error', 'achievement'],
      'Invalid notification type'
    ),
  title: yup
    .string()
    .required('Title is required')
    .max(100, 'Title must be at most 100 characters'),
  body: yup
    .string()
    .required('Body is required')
    .max(500, 'Body must be at most 500 characters'),
  data: yup.object().optional(),
  image: yup.string().url('Invalid URL format').optional(),
  icon: yup.string().url('Invalid URL format').optional(),
  priority: yup
    .string()
    .oneOf(['low', 'normal', 'high', 'urgent'], 'Invalid priority')
    .default('normal'),
  expiresAt: yup.date().optional(),
});

export const notificationTemplateSchema = yup.object().shape({
  type: yup
    .string()
    .required('Notification type is required')
    .oneOf(
      ['like', 'comment', 'share', 'follow', 'mention', 'message', 'system', 
       'friend_request', 'group_invite', 'event_reminder', 'warning', 'info', 
       'success', 'error', 'achievement'],
      'Invalid notification type'
    ),
  title: yup
    .string()
    .required('Title is required')
    .max(100, 'Title must be at most 100 characters'),
  body: yup
    .string()
    .required('Body is required')
    .max(500, 'Body must be at most 500 characters'),
  variables: yup.array().of(yup.string()).optional(),
  defaultPriority: yup
    .string()
    .oneOf(['low', 'normal', 'high', 'urgent'], 'Invalid priority')
    .default('normal'),
  defaultExpiry: yup.number().min(0).default(24 * 60 * 60 * 1000), // 24 hours
  enabled: yup.boolean().default(true),
});

export const notificationBatchSchema = yup.object().shape({
  notifications: yup.array().of(createNotificationSchema).required(),
  scheduleAt: yup.date().optional(),
  priority: yup
    .string()
    .oneOf(['low', 'normal', 'high', 'urgent'], 'Invalid priority')
    .default('normal'),
});

export const notificationTestSchema = yup.object().shape({
  userId: yup.string().required('User ID is required'),
  templateId: yup.string().required('Template ID is required'),
  variables: yup.object().optional(),
  channel: yup
    .string()
    .oneOf(['email', 'push', 'sms', 'inApp'], 'Invalid channel')
    .required(),
});

export const notificationAnalyticsSchema = yup.object().shape({
  dateFrom: yup.date().required('Start date is required'),
  dateTo: yup.date().required('End date is required'),
  groupBy: yup
    .string()
    .oneOf(['day', 'week', 'month', 'year'], 'Invalid group by')
    .default('day'),
  metrics: yup.array().of(
    yup.string().oneOf(['sent', 'delivered', 'opened', 'clicked', 'failed'], 'Invalid metric')
  ).default(['sent', 'delivered', 'opened', 'clicked']),
  filters: yup.object().optional(),
});

export const notificationOverrideSchema = yup.object().shape({
  type: yup
    .string()
    .required('Notification type is required')
    .oneOf(
      ['like', 'comment', 'share', 'follow', 'mention', 'message', 'system', 
       'friend_request', 'group_invite', 'event_reminder', 'warning', 'info', 
       'success', 'error', 'achievement'],
      'Invalid notification type'
    ),
  channel: yup
    .string()
    .oneOf(['email', 'push', 'sms', 'inApp'], 'Invalid channel')
    .required(),
  enabled: yup.boolean().required(),
  priority: yup
    .string()
    .oneOf(['low', 'normal', 'high', 'urgent'], 'Invalid priority')
    .default('normal'),
});