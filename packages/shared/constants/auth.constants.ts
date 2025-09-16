export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  USER_NOT_FOUND: 'User not found',
  EMAIL_ALREADY_EXISTS: 'Email already exists',
  USERNAME_ALREADY_EXISTS: 'Username already exists',
  ACCOUNT_DISABLED: 'Account is disabled',
  ACCOUNT_SUSPENDED: 'Account is suspended',
  ACCOUNT_DELETED: 'Account has been deleted',
  EMAIL_NOT_VERIFIED: 'Email not verified',
  PHONE_NOT_VERIFIED: 'Phone not verified',
  INVALID_TOKEN: 'Invalid token',
  EXPIRED_TOKEN: 'Token has expired',
  PASSWORD_TOO_WEAK: 'Password is too weak',
  PASSWORD_MISMATCH: 'Passwords do not match',
  TOO_MANY_ATTEMPTS: 'Too many attempts, please try again later',
  SOCIAL_AUTH_FAILED: 'Social authentication failed',
  TWO_FACTOR_REQUIRED: 'Two-factor authentication required',
  TWO_FACTOR_INVALID: 'Invalid two-factor code',
  TWO_FACTOR_SETUP_REQUIRED: 'Two-factor setup required',
  SESSION_EXPIRED: 'Session has expired',
  ACCESS_DENIED: 'Access denied',
  RATE_LIMITED: 'Rate limited, please try again later',
  MAINTENANCE_MODE: 'System is in maintenance mode',
  NETWORK_ERROR: 'Network error, please check your connection',
  UNKNOWN_ERROR: 'An unknown error occurred',
} as const;

export const AUTH_SUCCESS = {
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logout successful',
  REGISTER_SUCCESS: 'Registration successful',
  PASSWORD_RESET_SENT: 'Password reset instructions sent',
  PASSWORD_RESET_SUCCESS: 'Password reset successful',
  EMAIL_VERIFICATION_SENT: 'Email verification sent',
  EMAIL_VERIFIED: 'Email verified successfully',
  PHONE_VERIFIED: 'Phone verified successfully',
  PROFILE_UPDATED: 'Profile updated successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  EMAIL_CHANGED: 'Email changed successfully',
  TWO_FACTOR_ENABLED: 'Two-factor authentication enabled',
  TWO_FACTOR_DISABLED: 'Two-factor authentication disabled',
  ACCOUNT_DELETED: 'Account deleted successfully',
  SESSION_REVOKED: 'Session revoked successfully',
} as const;

export const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSymbols: true,
  maxAge: 90 * 24 * 60 * 60 * 1000, // 90 days
  history: 5, // remember last 5 passwords
};

export const TOKEN_CONFIG = {
  ACCESS_TOKEN_EXPIRY: '15m',
  REFRESH_TOKEN_EXPIRY: '7d',
  VERIFICATION_TOKEN_EXPIRY: '1h',
  PASSWORD_RESET_TOKEN_EXPIRY: '1h',
  INVITE_TOKEN_EXPIRY: '7d',
  SESSION_TOKEN_EXPIRY: '24h',
};

export const OAUTH_PROVIDERS = {
  GOOGLE: 'google',
  FACEBOOK: 'facebook',
  TWITTER: 'twitter',
  APPLE: 'apple',
  GITHUB: 'github',
  LINKEDIN: 'linkedin',
  MICROSOFT: 'microsoft',
  INSTAGRAM: 'instagram',
  SPOTIFY: 'spotify',
} as const;

export const TWO_FACTOR_METHODS = {
  APP: 'app',
  SMS: 'sms',
  EMAIL: 'email',
  BACKUP_CODE: 'backup_code',
} as const;

export const PERMISSIONS = {
  // User permissions
  VIEW_PROFILE: 'view_profile',
  EDIT_PROFILE: 'edit_profile',
  DELETE_PROFILE: 'delete_profile',
  VIEW_SETTINGS: 'view_settings',
  EDIT_SETTINGS: 'edit_settings',
  
  // Post permissions
  CREATE_POST: 'create_post',
  EDIT_POST: 'edit_post',
  DELETE_POST: 'delete_post',
  VIEW_POST: 'view_post',
  LIKE_POST: 'like_post',
  COMMENT_POST: 'comment_post',
  SHARE_POST: 'share_post',
  PIN_POST: 'pin_post',
  SCHEDULE_POST: 'schedule_post',
  
  // Message permissions
  SEND_MESSAGE: 'send_message',
  READ_MESSAGE: 'read_message',
  DELETE_MESSAGE: 'delete_message',
  CREATE_GROUP: 'create_group',
  MANAGE_GROUP: 'manage_group',
  
  // Notification permissions
  MANAGE_NOTIFICATIONS: 'manage_notifications',
  SEND_NOTIFICATIONS: 'send_notifications',
  
  // Admin permissions
  MANAGE_USERS: 'manage_users',
  MANAGE_POSTS: 'manage_posts',
  MANAGE_COMMENTS: 'manage_comments',
  MANAGE_REPORTS: 'manage_reports',
  MANAGE_ADS: 'manage_ads',
  VIEW_ANALYTICS: 'view_analytics',
  VIEW_LOGS: 'view_logs',
  MANAGE_SETTINGS: 'manage_settings',
  MANAGE_ROLES: 'manage_roles',
  MANAGE_PERMISSIONS: 'manage_permissions',
  
  // System permissions
  API_ACCESS: 'api_access',
  IMPERSONATE: 'impersonate',
  MAINTENANCE: 'maintenance',
  BYPASS_RATE_LIMIT: 'bypass_rate_limit',
} as const;

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
  USER: 'user',
  GUEST: 'guest',
  BOT: 'bot',
  PREMIUM: 'premium',
} as const;

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  [ROLES.ADMIN]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.EDIT_PROFILE,
    PERMISSIONS.CREATE_POST,
    PERMISSIONS.EDIT_POST,
    PERMISSIONS.DELETE_POST,
    PERMISSIONS.VIEW_POST,
    PERMISSIONS.LIKE_POST,
    PERMISSIONS.COMMENT_POST,
    PERMISSIONS.SHARE_POST,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.READ_MESSAGE,
    PERMISSIONS.DELETE_MESSAGE,
    PERMISSIONS.CREATE_GROUP,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_POSTS,
    PERMISSIONS.MANAGE_COMMENTS,
    PERMISSIONS.MANAGE_REPORTS,
    PERMISSIONS.MANAGE_ADS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.VIEW_LOGS,
    PERMISSIONS.MANAGE_SETTINGS,
    PERMISSIONS.API_ACCESS,
  ],
  [ROLES.MODERATOR]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.EDIT_PROFILE,
    PERMISSIONS.CREATE_POST,
    PERMISSIONS.EDIT_POST,
    PERMISSIONS.DELETE_POST,
    PERMISSIONS.VIEW_POST,
    PERMISSIONS.LIKE_POST,
    PERMISSIONS.COMMENT_POST,
    PERMISSIONS.SHARE_POST,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.READ_MESSAGE,
    PERMISSIONS.DELETE_MESSAGE,
    PERMISSIONS.CREATE_GROUP,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
    PERMISSIONS.MANAGE_POSTS,
    PERMISSIONS.MANAGE_COMMENTS,
    PERMISSIONS.MANAGE_REPORTS,
    PERMISSIONS.VIEW_ANALYTICS,
  ],
  [ROLES.USER]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.EDIT_PROFILE,
    PERMISSIONS.CREATE_POST,
    PERMISSIONS.EDIT_POST,
    PERMISSIONS.DELETE_POST,
    PERMISSIONS.VIEW_POST,
    PERMISSIONS.LIKE_POST,
    PERMISSIONS.COMMENT_POST,
    PERMISSIONS.SHARE_POST,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.READ_MESSAGE,
    PERMISSIONS.DELETE_MESSAGE,
    PERMISSIONS.CREATE_GROUP,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
  ],
  [ROLES.PREMIUM]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.EDIT_PROFILE,
    PERMISSIONS.CREATE_POST,
    PERMISSIONS.EDIT_POST,
    PERMISSIONS.DELETE_POST,
    PERMISSIONS.VIEW_POST,
    PERMISSIONS.LIKE_POST,
    PERMISSIONS.COMMENT_POST,
    PERMISSIONS.SHARE_POST,
    PERMISSIONS.SEND_MESSAGE,
    PERMISSIONS.READ_MESSAGE,
    PERMISSIONS.DELETE_MESSAGE,
    PERMISSIONS.CREATE_GROUP,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_NOTIFICATIONS,
    PERMISSIONS.PIN_POST,
    PERMISSIONS.SCHEDULE_POST,
    PERMISSIONS.API_ACCESS,
  ],
  [ROLES.GUEST]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.VIEW_POST,
  ],
  [ROLES.BOT]: [
    PERMISSIONS.VIEW_PROFILE,
    PERMISSIONS.VIEW_POST,
    PERMISSIONS.API_ACCESS,
    PERMISSIONS.SEND_NOTIFICATIONS,
  ],
};

export const AUTH_EVENTS = {
  LOGIN: 'auth:login',
  LOGOUT: 'auth:logout',
  REGISTER: 'auth:register',
  PASSWORD_RESET: 'auth:password_reset',
  EMAIL_VERIFICATION: 'auth:email_verification',
  TWO_FACTOR_SETUP: 'auth:two_factor_setup',
  SESSION_EXPIRED: 'auth:session_expired',
  ACCESS_DENIED: 'auth:access_denied',
  ACCOUNT_LOCKED: 'auth:account_locked',
  ACCOUNT_DELETED: 'auth:account_deleted',
};

export const SECURITY_HEADERS = {
  STRICT_TRANSPORT_SECURITY: 'max-age=31536000; includeSubDomains',
  X_CONTENT_TYPE_OPTIONS: 'nosniff',
  X_FRAME_OPTIONS: 'DENY',
  X_XSS_PROTECTION: '1; mode=block',
  REFERRER_POLICY: 'strict-origin-when-cross-origin',
  PERMISSIONS_POLICY: 'camera=(), microphone=(), geolocation=()',
  CONTENT_SECURITY_POLICY: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https:;",
};

export const PASSWORD_STRENGTH = {
  WEAK: 0,
  MEDIUM: 1,
  STRONG: 2,
  VERY_STRONG: 3,
} as const;

export const SESSION_MANAGEMENT = {
  MAX_CONCURRENT_SESSIONS: 5,
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes
  REMEMBER_ME_DURATION: 30 * 24 * 60 * 60 * 1000, // 30 days
  SESSION_CLEANUP_INTERVAL: 60 * 60 * 1000, // 1 hour
};

export const RATE_LIMIT_CONFIG = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 100, // limit each IP to 100 requests per windowMs
  MESSAGE: 'Too many requests from this IP, please try again later.',
  HEADERS: true,
};

export const COMPLIANCE = {
  GDPR: {
    DATA_RETENTION: 365 * 24 * 60 * 60 * 1000, // 1 year
    RIGHT_TO_BE_FORGOTTEN: true,
    DATA_PORTABILITY: true,
    CONSENT_MANAGEMENT: true,
  },
  CCPA: {
    DO_NOT_SELL: true,
    OPT_OUT: true,
    DATA_DELETION: true,
  },
  COPPA: {
    AGE_VERIFICATION: true,
    PARENTAL_CONSENT: true,
    RESTRICTED_FEATURES: true,
  },
};