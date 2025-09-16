export const APP_NAME = 'SocialApp';
export const APP_VERSION = '1.0.0';
export const APP_DESCRIPTION = 'A modern social media application';
export const APP_URL = process.env.REACT_APP_URL || 'http://localhost:3000';
export const APP_ENV = process.env.NODE_ENV || 'development';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
];

export const THEMES = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'auto', label: 'Auto', icon: '⚙️' },
  { value: 'system', label: 'System', icon: '💻' },
];

export const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'America/Denver',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
];

export const DATE_FORMATS = [
  { value: 'YYYY-MM-DD', label: 'ISO (2023-12-31)', example: '2023-12-31' },
  { value: 'MM/DD/YYYY', label: 'US (12/31/2023)', example: '12/31/2023' },
  { value: 'DD/MM/YYYY', label: 'EU (31/12/2023)', example: '31/12/2023' },
  { value: 'DD MMM YYYY', label: 'Short (31 Dec 2023)', example: '31 Dec 2023' },
  { value: 'MMMM DD, YYYY', label: 'Long (December 31, 2023)', example: 'December 31, 2023' },
];

export const TIME_FORMATS = [
  { value: '12h', label: '12-hour (3:45 PM)', example: '3:45 PM' },
  { value: '24h', label: '24-hour (15:45)', example: '15:45' },
];

export const PRIVACY_SETTINGS = {
  PUBLIC: 'public',
  FRIENDS: 'friends',
  ONLY_ME: 'only_me',
  CUSTOM: 'custom',
} as const;

export const NOTIFICATION_TYPES = {
  LIKE: 'like',
  COMMENT: 'comment',
  SHARE: 'share',
  FOLLOW: 'follow',
  MENTION: 'mention',
  MESSAGE: 'message',
  SYSTEM: 'system',
  FRIEND_REQUEST: 'friend_request',
  GROUP_INVITE: 'group_invite',
  EVENT_REMINDER: 'event_reminder',
} as const;

export const NOTIFICATION_PRIORITIES = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_AUDIO_SIZE = 10 * 1024 * 1024; // 10MB

export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'application/pdf',
  'text/plain',
];

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

export const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/webm',
];

export const ALLOWED_AUDIO_TYPES = [
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/flac',
];

export const PAGINATION_LIMITS = [10, 25, 50, 100];
export const INFINITE_SCROLL_THRESHOLD = 100; // pixels from bottom
export const INFINITE_SCROLL_DEBOUNCE = 300; // milliseconds

export const DEFAULT_PAGINATION = {
  page: 1,
  limit: 25,
};

export const RATE_LIMITS = {
  LOGIN: { attempts: 5, window: 15 * 60 * 1000 }, // 5 attempts per 15 minutes
  REGISTER: { attempts: 3, window: 60 * 60 * 1000 }, // 3 attempts per hour
  PASSWORD_RESET: { attempts: 3, window: 60 * 60 * 1000 }, // 3 attempts per hour
  API: { requests: 1000, window: 15 * 60 * 1000 }, // 1000 requests per 15 minutes
  UPLOAD: { requests: 50, window: 60 * 60 * 1000 }, // 50 uploads per hour
  MESSAGES: { requests: 100, window: 60 * 1000 }, // 100 messages per minute
};

export const SESSION_CONFIG = {
  timeout: 24 * 60 * 60 * 1000, // 24 hours
  refreshInterval: 60 * 60 * 1000, // 1 hour
  rememberMeTimeout: 30 * 24 * 60 * 60 * 1000, // 30 days
};

export const CACHE_TTL = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 2 * 60 * 60 * 1000, // 2 hours
  VERY_LONG: 24 * 60 * 60 * 1000, // 24 hours
  EXTRA_LONG: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  THEME: 'theme',
  LANGUAGE: 'language',
  TIMEZONE: 'timezone',
  NOTIFICATION_PREFERENCES: 'notification_preferences',
  RECENT_SEARCHES: 'recent_searches',
  CACHE: 'app_cache',
  SESSION: 'user_session',
};

export const ERROR_BOUNDARY_CONFIG = {
  MAX_ERRORS: 3,
  RESET_TIMEOUT: 30 * 1000, // 30 seconds
};

export const PERFORMANCE_METRICS = {
  LONG_TASK_THRESHOLD: 50, // milliseconds
  FPS_THRESHOLD: 30, // frames per second
  MEMORY_THRESHOLD: 0.8, // 80% memory usage
};

export const ACCESSIBILITY = {
  FONT_SIZES: ['small', 'medium', 'large', 'x-large'],
  COLOR_CONTRAST: 4.5, // WCAG AA standard
  REDUCED_MOTION: 'reduce',
  KEYBOARD_NAVIGATION: true,
};

export const SEO = {
  DEFAULT_TITLE: 'SocialApp - Connect with friends and the world around you',
  DEFAULT_DESCRIPTION: 'SocialApp is a modern social media platform where you can share moments, connect with friends, and discover new communities.',
  DEFAULT_KEYWORDS: 'social media, connect, share, friends, community, photos, videos',
  DEFAULT_IMAGE: '/images/og-image.jpg',
  TWITTER_HANDLE: '@socialapp',
  FACEBOOK_APP_ID: '1234567890',
};

export const MONETIZATION = {
  AD_INTERVAL: 5, // show ad after every 5 posts
  AD_DURATION: 30, // seconds
  PREMIUM_PRICE: 9.99, // USD per month
  PREMIUM_FEATURES: ['no_ads', 'custom_themes', 'advanced_analytics', 'priority_support'],
};

export const SECURITY = {
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_REQUIREMENTS: {
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  },
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes
  MAX_SESSIONS: 5,
  TWO_FACTOR_ENABLED: true,
  ENCRYPTION_ALGORITHM: 'AES-256-CBC',
  HASH_ALGORITHM: 'SHA256',
  TOKEN_EXPIRY: 15 * 60 * 1000, // 15 minutes
};

export const ANALYTICS = {
  TRACKING_ID: process.env.REACT_APP_GA_TRACKING_ID || '',
  EVENTS: {
    PAGE_VIEW: 'page_view',
    BUTTON_CLICK: 'button_click',
    FORM_SUBMIT: 'form_submit',
    SOCIAL_SHARE: 'social_share',
    PURCHASE: 'purchase',
    SIGN_UP: 'sign_up',
    LOGIN: 'login',
    SEARCH: 'search',
  },
};

export const LEGAL = {
  TERMS_URL: '/terms',
  PRIVACY_URL: '/privacy',
  COOKIE_URL: '/cookies',
  GDPR_COMPLIANT: true,
  CCPA_COMPLIANT: true,
  AGE_REQUIREMENT: 13,
};