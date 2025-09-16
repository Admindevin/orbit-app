export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: NotificationData;
  image?: string;
  icon?: string;
  priority: NotificationPriority;
  read: boolean;
  clicked: boolean;
  createdAt: Date;
  expiresAt?: Date;
  metadata?: Record<string, any>;
}

export type NotificationType = 
  | 'like'
  | 'comment'
  | 'share'
  | 'follow'
  | 'mention'
  | 'message'
  | 'system'
  | 'warning'
  | 'info'
  | 'success'
  | 'error'
  | 'friend_request'
  | 'group_invite'
  | 'event_reminder'
  | 'post_approval'
  | 'verification'
  | 'achievement';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface NotificationData {
  [key: string]: any;
  postId?: string;
  commentId?: string;
  userId?: string;
  conversationId?: string;
  messageId?: string;
  url?: string;
  deepLink?: string;
  action?: string;
  badge?: number;
  sound?: string;
  category?: string;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
  inApp: boolean;
  types: {
    [key in NotificationType]: boolean;
  };
  quietHours?: QuietHours;
}

export interface QuietHours {
  enabled: boolean;
  start: string; // HH:mm format
  end: string;   // HH:mm format
  timezone: string;
}

export interface NotificationFilter {
  type?: NotificationType;
  read?: boolean;
  priority?: NotificationPriority;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  search?: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
  read: number;
  clicked: number;
  byType: {
    [key in NotificationType]: number;
  };
  byPriority: {
    [key in NotificationPriority]: number;
  };
  deliveryRate: number;
  clickRate: number;
}

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  expirationTime?: number;
}

export interface NotificationSettings {
  global: NotificationPreferences;
  channels: {
    [channel: string]: NotificationPreferences;
  };
  overrides: NotificationOverride[];
}

export interface NotificationOverride {
  id: string;
  type: NotificationType;
  channel: 'email' | 'push' | 'sms' | 'inApp';
  enabled: boolean;
  priority: NotificationPriority;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationTemplate {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  variables: string[];
  defaultPriority: NotificationPriority;
  defaultExpiry: number; // in milliseconds
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationBatch {
  notifications: Notification[];
  total: number;
  successful: number;
  failed: number;
  sentAt: Date;
}

export interface NotificationAnalytics {
  date: Date;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  failed: number;
  byPlatform: Record<string, number>;
  byType: Record<NotificationType, number>;
}