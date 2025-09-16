import * as yup from 'yup';
import { ValidatorUtil } from '../utils/validator.util';
import { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } from '../constants/app.constants';

export const createConversationSchema = yup.object().shape({
  type: yup
    .string()
    .required('Conversation type is required')
    .oneOf(['direct', 'group', 'channel'], 'Invalid conversation type'),
  participantIds: yup
    .array()
    .of(yup.string().required())
    .min(1, 'At least one participant is required')
    .max(100, 'Maximum 100 participants allowed')
    .test('unique-participants', 'Participant IDs must be unique', (value) => {
      if (!value) return true;
      return new Set(value).size === value.length;
    }),
  name: yup
    .string()
    .when('type', {
      is: (type: string) => type !== 'direct',
      then: yup
        .string()
        .required('Group name is required')
        .min(1, 'Group name must be at least 1 character')
        .max(100, 'Group name must be at most 100 characters'),
      otherwise: yup.string().optional().nullable(),
    }),
  avatar: yup
    .mixed()
    .test('file-size', 'File too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_FILE_SIZE;
    })
    .test('file-type', 'Invalid file type', (file: any) => {
      if (!file) return true;
      return ALLOWED_FILE_TYPES.includes(file.type);
    })
    .optional(),
  metadata: yup.object().optional(),
});

export const updateConversationSchema = yup.object().shape({
  name: yup
    .string()
    .min(1, 'Name must be at least 1 character')
    .max(100, 'Name must be at most 100 characters')
    .optional(),
  avatar: yup
    .mixed()
    .test('file-size', 'File too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_FILE_SIZE;
    })
    .test('file-type', 'Invalid file type', (file: any) => {
      if (!file) return true;
      return ALLOWED_FILE_TYPES.includes(file.type);
    })
    .optional(),
  metadata: yup.object().optional(),
});

export const sendMessageSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  content: yup
    .string()
    .required('Message content is required')
    .min(1, 'Message must be at least 1 character')
    .max(2000, 'Message must be at most 2000 characters')
    .test('not-empty', 'Message cannot be only whitespace', value => 
      value ? value.trim().length > 0 : false
    ),
  type: yup
    .string()
    .oneOf(['text', 'image', 'video', 'audio', 'file', 'location', 'contact', 'sticker', 'system'], 'Invalid message type')
    .default('text'),
  media: yup
    .mixed()
    .test('file-size', 'File too large', (file: any) => {
      if (!file) return true;
      return file.size <= MAX_FILE_SIZE;
    })
    .test('file-type', 'Invalid file type', (file: any) => {
      if (!file) return true;
      return ALLOWED_FILE_TYPES.includes(file.type);
    })
    .optional(),
  replyToId: yup.string().optional().nullable(),
  metadata: yup.object().optional(),
});

export const messageFilterSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  type: yup
    .string()
    .oneOf(['text', 'image', 'video', 'audio', 'file', 'location', 'contact', 'sticker', 'system'], 'Invalid message type')
    .optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  search: yup.string().max(100, 'Search query must be at most 100 characters').optional(),
  hasMedia: yup.boolean().optional(),
  hasReactions: yup.boolean().optional(),
  sortBy: yup
    .string()
    .oneOf(['createdAt', 'updatedAt'], 'Invalid sort field')
    .optional(),
  sortOrder: yup
    .string()
    .oneOf(['asc', 'desc'], 'Invalid sort order')
    .optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(50),
});

export const conversationFilterSchema = yup.object().shape({
  type: yup
    .string()
    .oneOf(['direct', 'group', 'channel'], 'Invalid conversation type')
    .optional(),
  participantId: yup.string().optional(),
  search: yup.string().max(100, 'Search query must be at most 100 characters').optional(),
  isMuted: yup.boolean().optional(),
  isArchived: yup.boolean().optional(),
  hasUnread: yup.boolean().optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
});

export const typingIndicatorSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  isTyping: yup.boolean().required('Typing status is required'),
});

export const markReadSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  messageId: yup.string().optional(),
});

export const mediaUploadMessageSchema = yup.object().shape({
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
});

export const conversationInviteSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  inviteeId: yup.string().required('Invitee ID is required'),
  message: yup.string().max(200, 'Message must be at most 200 characters').optional(),
});

export const messageReactionSchema = yup.object().shape({
  messageId: yup.string().required('Message ID is required'),
  emoji: yup
    .string()
    .required('Emoji is required')
    .max(10, 'Emoji must be at most 10 characters')
    .matches(/^[\p{Emoji}]$/u, 'Invalid emoji'),
});

export const messageSearchSchema = yup.object().shape({
  query: yup.string().required('Search query is required').max(100, 'Search query must be at most 100 characters'),
  conversationId: yup.string().optional(),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  page: yup.number().min(1).default(1),
  limit: yup.number().min(1).max(100).default(25),
});

export const messageExportSchema = yup.object().shape({
  conversationId: yup.string().required('Conversation ID is required'),
  format: yup
    .string()
    .oneOf(['json', 'csv', 'pdf'], 'Invalid format')
    .default('json'),
  dateFrom: yup.date().optional(),
  dateTo: yup.date().optional(),
  includeMedia: yup.boolean().default(false),
});