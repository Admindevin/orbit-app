export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001/api';
export const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:3001';
export const CDN_URL = process.env.REACT_APP_CDN_URL || 'http://localhost:3001/uploads';
export const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3001';

export const API_ENDPOINTS = {
  // Auth endpoints
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    VERIFY_EMAIL: '/auth/verify-email',
    RESEND_VERIFICATION: '/auth/resend-verification',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    CHANGE_PASSWORD: '/auth/change-password',
    CHANGE_EMAIL: '/auth/change-email',
    SOCIAL_AUTH: '/auth/social',
    TWO_FACTOR: '/auth/2fa',
    TWO_FACTOR_SETUP: '/auth/2fa/setup',
    TWO_FACTOR_VERIFY: '/auth/2fa/verify',
    TWO_FACTOR_DISABLE: '/auth/2fa/disable',
    SESSIONS: '/auth/sessions',
    REVOKE_SESSION: '/auth/sessions/:id',
  },

  // User endpoints
  USERS: {
    BASE: '/users',
    PROFILE: '/users/profile',
    ME: '/users/me',
    SEARCH: '/users/search',
    FOLLOW: '/users/:id/follow',
    UNFOLLOW: '/users/:id/unfollow',
    FOLLOWERS: '/users/:id/followers',
    FOLLOWING: '/users/:id/following',
    BLOCK: '/users/:id/block',
    UNBLOCK: '/users/:id/unblock',
    MUTE: '/users/:id/mute',
    UNMUTE: '/users/:id/unmute',
    SESSIONS: '/users/sessions',
    PREFERENCES: '/users/preferences',
    UPLOAD_AVATAR: '/users/upload-avatar',
    STATS: '/users/:id/stats',
    ACTIVITY: '/users/:id/activity',
    REPORT: '/users/:id/report',
    DELETE_ACCOUNT: '/users/delete-account',
    EXPORT_DATA: '/users/export-data',
  },

  // Post endpoints
  POSTS: {
    BASE: '/posts',
    FEED: '/posts/feed',
    USER: '/posts/user/:userId',
    LIKE: '/posts/:id/like',
    UNLIKE: '/posts/:id/unlike',
    SAVE: '/posts/:id/save',
    UNSAVE: '/posts/:id/unsave',
    SHARE: '/posts/:id/share',
    COMMENTS: '/posts/:id/comments',
    MEDIA_UPLOAD: '/posts/upload-media',
    STATS: '/posts/:id/stats',
    REPORT: '/posts/:id/report',
    PIN: '/posts/:id/pin',
    UNPIN: '/posts/:id/unpin',
    SCHEDULE: '/posts/schedule',
    DRAFTS: '/posts/drafts',
    TRENDING: '/posts/trending',
    RECOMMENDATIONS: '/posts/recommendations',
    SEARCH: '/posts/search',
  },

  // Comment endpoints
  COMMENTS: {
    BASE: '/comments',
    LIKE: '/comments/:id/like',
    UNLIKE: '/comments/:id/unlike',
    REPLY: '/comments/:id/reply',
    REPORT: '/comments/:id/report',
    THREAD: '/comments/:id/thread',
  },

  // Message endpoints
  MESSAGES: {
    CONVERSATIONS: '/messages/conversations',
    CONVERSATION: '/messages/conversations/:id',
    MESSAGES: '/messages/conversations/:id/messages',
    MARK_READ: '/messages/conversations/:id/read',
    TYPING: '/messages/conversations/:id/typing',
    UPLOAD: '/messages/upload',
    SEARCH: '/messages/search',
    INVITES: '/messages/invites',
    STATS: '/messages/conversations/:id/stats',
    EXPORT: '/messages/conversations/:id/export',
  },

  // Notification endpoints
  NOTIFICATIONS: {
    BASE: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_READ: '/notifications/:id/read',
    MARK_ALL_READ: '/notifications/read-all',
    PREFERENCES: '/notifications/preferences',
    SUBSCRIBE: '/notifications/subscribe',
    UNSUBSCRIBE: '/notifications/unsubscribe',
    TEMPLATES: '/notifications/templates',
    STATS: '/notifications/stats',
    TEST: '/notifications/test',
  },

  // Ad endpoints
  ADS: {
    BASE: '/ads',
    IMPRESSION: '/ads/:id/impression',
    CLICK: '/ads/:id/click',
    CONVERSION: '/ads/:id/conversion',
    STATS: '/ads/:id/stats',
    REPORT: '/ads/:id/report',
    CAMPAIGNS: '/ads/campaigns',
    CREATIVES: '/ads/creatives',
    BID: '/ads/bid',
    AUCTION: '/ads/auction',
    TARGETING: '/ads/targeting',
  },

  // Admin endpoints
  ADMIN: {
    USERS: '/admin/users',
    POSTS: '/admin/posts',
    COMMENTS: '/admin/comments',
    REPORTS: '/admin/reports',
    ADS: '/admin/ads',
    ANALYTICS: '/admin/analytics',
    STATS: '/admin/stats',
    LOGS: '/admin/logs',
    SETTINGS: '/admin/settings',
    ROLES: '/admin/roles',
    PERMISSIONS: '/admin/permissions',
    MAINTENANCE: '/admin/maintenance',
    BACKUP: '/admin/backup',
    IMPORT: '/admin/import',
    EXPORT: '/admin/export',
  },

  // File endpoints
  FILES: {
    UPLOAD: '/files/upload',
    DOWNLOAD: '/files/download/:id',
    DELETE: '/files/:id',
    LIST: '/files',
    QUOTA: '/files/quota',
  },

  // Search endpoints
  SEARCH: {
    GLOBAL: '/search',
    USERS: '/search/users',
    POSTS: '/search/posts',
    COMMENTS: '/search/comments',
    MESSAGES: '/search/messages',
    TRENDING: '/search/trending',
    SUGGESTIONS: '/search/suggestions',
    HISTORY: '/search/history',
  },

  // Analytics endpoints
  ANALYTICS: {
    OVERVIEW: '/analytics/overview',
    USERS: '/analytics/users',
    ENGAGEMENT: '/analytics/engagement',
    REVENUE: '/analytics/revenue',
    TRAFFIC: '/analytics/traffic',
    EVENTS: '/analytics/events',
    EXPORT: '/analytics/export',
  },

  // System endpoints
  SYSTEM: {
    HEALTH: '/system/health',
    STATUS: '/system/status',
    INFO: '/system/info',
    METRICS: '/system/metrics',
    CONFIG: '/system/config',
    CACHE: '/system/cache',
  },
} as const;

export const HTTP_STATUS = {
  // Success
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  PARTIAL_CONTENT: 206,

  // Redirection
  MOVED_PERMANENTLY: 301,
  FOUND: 302,
  SEE_OTHER: 303,
  NOT_MODIFIED: 304,
  TEMPORARY_REDIRECT: 307,
  PERMANENT_REDIRECT: 308,

  // Client errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  NOT_ACCEPTABLE: 406,
  CONFLICT: 409,
  GONE: 410,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  LEGAL_REASONS: 451,

  // Server errors
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
  NETWORK_AUTHENTICATION_REQUIRED: 511,
} as const;

export const HTTP_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  PATCH: 'PATCH',
  DELETE: 'DELETE',
  OPTIONS: 'OPTIONS',
  HEAD: 'HEAD',
  CONNECT: 'CONNECT',
  TRACE: 'TRACE',
} as const;

export const ERROR_CODES = {
  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  REQUIRED_FIELD: 'REQUIRED_FIELD',
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  INVALID_TOKEN: 'INVALID_TOKEN',
  EXPIRED_TOKEN: 'EXPIRED_TOKEN',
  INVALID_FORMAT: 'INVALID_FORMAT',
  INVALID_TYPE: 'INVALID_TYPE',
  INVALID_LENGTH: 'INVALID_LENGTH',
  INVALID_RANGE: 'INVALID_RANGE',
  INVALID_VALUE: 'INVALID_VALUE',

  // Auth errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  ACCOUNT_DELETED: 'ACCOUNT_DELETED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  PHONE_NOT_VERIFIED: 'PHONE_NOT_VERIFIED',
  TWO_FACTOR_REQUIRED: 'TWO_FACTOR_REQUIRED',
  TWO_FACTOR_INVALID: 'TWO_FACTOR_INVALID',

  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',
  GONE: 'GONE',
  TOO_LARGE: 'TOO_LARGE',
  TOO_MANY: 'TOO_MANY',

  // System errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  RATE_LIMITED: 'RATE_LIMITED',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE',
  NETWORK_ERROR: 'NETWORK_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  CACHE_ERROR: 'CACHE_ERROR',
  FILE_ERROR: 'FILE_ERROR',

  // Business logic errors
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  PAYMENT_REQUIRED: 'PAYMENT_REQUIRED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  FEATURE_DISABLED: 'FEATURE_DISABLED',
  VERSION_DEPRECATED: 'VERSION_DEPRECATED',

  // Third-party errors
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  API_LIMIT_EXCEEDED: 'API_LIMIT_EXCEEDED',
  INVALID_CONFIGURATION: 'INVALID_CONFIGURATION',
} as const;

export const RATE_LIMIT_HEADERS = {
  LIMIT: 'X-RateLimit-Limit',
  REMAINING: 'X-RateLimit-Remaining',
  RESET: 'X-RateLimit-Reset',
  RETRY_AFTER: 'Retry-After',
  POLICY: 'RateLimit-Policy',
} as const;

export const CACHE_HEADERS = {
  CACHE_CONTROL: 'Cache-Control',
  ETAG: 'ETag',
  LAST_MODIFIED: 'Last-Modified',
  EXPIRES: 'Expires',
  AGE: 'Age',
  VARY: 'Vary',
  PRAGMA: 'Pragma',
} as const;

export const AUTH_HEADERS = {
  AUTHORIZATION: 'Authorization',
  BEARER: 'Bearer',
  API_KEY: 'X-API-Key',
  CLIENT_ID: 'X-Client-ID',
  CLIENT_SECRET: 'X-Client-Secret',
  CSRF_TOKEN: 'X-CSRF-Token',
  TWO_FACTOR_TOKEN: 'X-2FA-Token',
} as const;

export const CONTENT_TYPES = {
  JSON: 'application/json',
  FORM_DATA: 'multipart/form-data',
  FORM_URLENCODED: 'application/x-www-form-urlencoded',
  TEXT: 'text/plain',
  HTML: 'text/html',
  XML: 'application/xml',
  OCTET_STREAM: 'application/octet-stream',
  PDF: 'application/pdf',
  ZIP: 'application/zip',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  GIF: 'image/gif',
  WEBP: 'image/webp',
  SVG: 'image/svg+xml',
  MP4: 'video/mp4',
  MPEG: 'video/mpeg',
  WEBM: 'video/webm',
  MP3: 'audio/mpeg',
  WAV: 'audio/wav',
  OGG: 'audio/ogg',
} as const;

export const API_VERSION = {
  CURRENT: 'v1',
  SUPPORTED: ['v1'],
  DEFAULT: 'v1',
} as const;

export const RESPONSE_FORMATS = {
  JSON: 'json',
  XML: 'xml',
  CSV: 'csv',
  PDF: 'pdf',
} as const;

export const COMPRESSION_ALGORITHMS = {
  GZIP: 'gzip',
  DEFLATE: 'deflate',
  BROTLI: 'br',
} as const;

export const ENCODING_TYPES = {
  UTF8: 'utf-8',
  BASE64: 'base64',
  HEX: 'hex',
  ASCII: 'ascii',
} as const;

export const API_DOCUMENTATION = {
  SWAGGER: '/api-docs',
  REDOC: '/api-docs/redoc',
  OPENAPI_SPEC: '/api-docs/json',
} as const;

export const MONITORING = {
  HEALTH_CHECK: '/health',
  METRICS: '/metrics',
  STATUS: '/status',
  READINESS: '/ready',
  LIVENESS: '/live',
} as const;

export const SECURITY = {
  CORS_ORIGINS: process.env.REACT_APP_CORS_ORIGINS?.split(',') || [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://yourdomain.com',
  ],
  ALLOWED_METHODS: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  ALLOWED_HEADERS: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-API-Key',
    'X-CSRF-Token',
    'X-2FA-Token',
  ],
  EXPOSED_HEADERS: [
    'Content-Range',
    'X-Total-Count',
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
  ],
  CREDENTIALS: true,
  MAX_AGE: 86400, // 24 hours
} as const;