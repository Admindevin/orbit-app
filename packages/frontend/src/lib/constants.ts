// App constants
export const APP_NAME = 'Orbit'
export const APP_VERSION = '1.0.0'
export const APP_DESCRIPTION = 'A social media platform for billions of users'

// API endpoints
export const API_ENDPOINTS = {
  // Auth endpoints
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    VERIFY_EMAIL: '/auth/verify-email',
  },

  // User endpoints
  USERS: {
    BASE: '/users',
    PROFILE: (username: string) => `/users/${username}`,
    FOLLOW: (userId: string) => `/users/${userId}/follow`,
    UNFOLLOW: (userId: string) => `/users/${userId}/unfollow`,
    FOLLOWERS: (userId: string) => `/users/${userId}/followers`,
    FOLLOWING: (userId: string) => `/users/${userId}/following`,
    SEARCH: '/users/search',
  },

  // Post endpoints
  POSTS: {
    BASE: '/posts',
    SINGLE: (postId: string) => `/posts/${postId}`,
    FEED: '/posts/feed',
    USER: (username: string) => `/posts/user/${username}`,
    LIKE: (postId: string) => `/posts/${postId}/like`,
    UNLIKE: (postId: string) => `/posts/${postId}/unlike`,
    COMMENTS: (postId: string) => `/posts/${postId}/comments`,
    COMMENT: (postId: string, commentId: string) => `/posts/${postId}/comments/${commentId}`,
    TRENDING: '/posts/trending',
    SEARCH: '/posts/search',
  },

  // Media endpoints
  MEDIA: {
    UPLOAD: '/media/upload',
    DELETE: (mediaId: string) => `/media/${mediaId}`,
  },

  // Notification endpoints
  NOTIFICATIONS: {
    BASE: '/notifications',
    MARK_READ: (notificationId: string) => `/notifications/${notificationId}/read`,
    MARK_ALL_READ: '/notifications/read-all',
    SETTINGS: '/notifications/settings',
  },

  // Message endpoints
  MESSAGES: {
    BASE: '/messages',
    CONVERSATIONS: '/messages/conversations',
    CONVERSATION: (conversationId: string) => `/messages/conversations/${conversationId}`,
    MARK_READ: (conversationId: string) => `/messages/conversations/${conversationId}/read`,
  },

  // Search endpoints
  SEARCH: {
    BASE: '/search',
    SUGGESTIONS: '/search/suggestions',
    TRENDING: '/search/trending',
  },

  // Analytics endpoints
  ANALYTICS: {
    BASE: '/analytics',
    USER: '/analytics/user',
    POST: (postId: string) => `/analytics/posts/${postId}`,
  },
} as const

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'authToken',
  USER_DATA: 'userData',
  THEME: 'theme',
  LANGUAGE: 'language',
  NOTIFICATION_SETTINGS: 'notificationSettings',
  RECENT_SEARCHES: 'recentSearches',
  DRAFT_POSTS: 'draftPosts',
} as const

// Socket events
export const SOCKET_EVENTS = {
  // Connection events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',

  // Message events
  MESSAGE: 'message',
  MESSAGE_SEND: 'message:send',
  MESSAGE_UPDATE: 'message:update',
  MESSAGE_READ: 'message:read',
  MESSAGE_TYPING: 'message:typing',

  // Conversation events
  CONVERSATION_JOIN: 'conversation:join',
  CONVERSATION_LEAVE: 'conversation:leave',
  CONVERSATION_UPDATE: 'conversation:update',

  // Notification events
  NOTIFICATION: 'notification',
  NOTIFICATION_READ: 'notification:read',

  // Post events
  POST_CREATE: 'post:create',
  POST_UPDATE: 'post:update',
  POST_DELETE: 'post:delete',
  POST_LIKE: 'post:like',
  POST_UNLIKE: 'post:unlike',
  POST_COMMENT: 'post:comment',

  // User events
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
  USER_UPDATE: 'user:update',

  // Room events
  ROOM_JOIN: 'room:join',
  ROOM_LEAVE: 'room:leave',
} as const

// Error codes
export const ERROR_CODES = {
  // Authentication errors
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION_ERROR: 422,
  RATE_LIMIT: 429,
  SERVER_ERROR: 500,

  // Custom error codes
  USER_NOT_FOUND: 1001,
  POST_NOT_FOUND: 1002,
  CONVERSATION_NOT_FOUND: 1003,
  MEDIA_UPLOAD_FAILED: 1004,
  INVALID_TOKEN: 1005,
  EMAIL_ALREADY_EXISTS: 1006,
  USERNAME_ALREADY_EXISTS: 1007,
} as const

// Feature flags
export const FEATURE_FLAGS = {
  ENABLE_CHAT: true,
  ENABLE_VIDEO_UPLOAD: true,
  ENABLE_STORIES: false,
  ENABLE_VERIFICATION: true,
  ENABLE_MONETIZATION: false,
  ENABLE_ANALYTICS: true,
} as const

// App configuration
export const APP_CONFIG = {
  // Pagination
  POSTS_PER_PAGE: 20,
  COMMENTS_PER_PAGE: 10,
  USERS_PER_PAGE: 15,
  MESSAGES_PER_PAGE: 50,

  // File upload limits
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  MAX_IMAGE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_VIDEO_SIZE: 50 * 1024 * 1024, // 50MB
  MAX_AUDIO_SIZE: 5 * 1024 * 1024, // 5MB

  // Media constraints
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/webm', 'video/ogg'],
  ALLOWED_AUDIO_TYPES: ['audio/mpeg', 'audio/wav', 'audio/ogg'],

  // Validation limits
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
  PASSWORD_MIN_LENGTH: 8,
  POST_MAX_LENGTH: 1000,
  COMMENT_MAX_LENGTH: 500,
  BIO_MAX_LENGTH: 160,

  // Cache times (in milliseconds)
  CACHE_TTL: {
    SHORT: 5 * 60 * 1000, // 5 minutes
    MEDIUM: 30 * 60 * 1000, // 30 minutes
    LONG: 24 * 60 * 60 * 1000, // 24 hours
  },

  // Retry configuration
  MAX_RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,

  // Timeouts
  REQUEST_TIMEOUT: 30000,
  SOCKET_TIMEOUT: 20000,
  UPLOAD_TIMEOUT: 60000,
} as const

// Social media platforms
export const SOCIAL_PLATFORMS = {
  TWITTER: 'twitter',
  FACEBOOK: 'facebook',
  INSTAGRAM: 'instagram',
  LINKEDIN: 'linkedin',
  YOUTUBE: 'youtube',
  TIKTOK: 'tiktok',
} as const

// Notification types
export const NOTIFICATION_TYPES = {
  LIKE: 'like',
  COMMENT: 'comment',
  FOLLOW: 'follow',
  MENTION: 'mention',
  REPOST: 'repost',
  MESSAGE: 'message',
  SYSTEM: 'system',
} as const

// Theme modes
export const THEME_MODES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const

// User roles
export const USER_ROLES = {
  USER: 'user',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const

// Privacy settings
export const PRIVACY_SETTINGS = {
  PUBLIC: 'public',
  PRIVATE: 'private',
  FRIENDS: 'friends',
  FOLLOWERS: 'followers',
} as const

// Export all constants
export default {
  APP_NAME,
  APP_VERSION,
  APP_DESCRIPTION,
  API_ENDPOINTS,
  STORAGE_KEYS,
  SOCKET_EVENTS,
  ERROR_CODES,
  FEATURE_FLAGS,
  APP_CONFIG,
  SOCIAL_PLATFORMS,
  NOTIFICATION_TYPES,
  THEME_MODES,
  USER_ROLES,
  PRIVACY_SETTINGS,
}