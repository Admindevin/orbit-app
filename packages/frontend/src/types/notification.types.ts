export interface User {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  isVerified: boolean;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  user?: User;
  targetId?: string;
  targetType?: NotificationTargetType;
  isRead: boolean;
  createdAt: string;
  metadata?: NotificationMetadata;
}

export type NotificationType = 
  | 'like'
  | 'comment'
  | 'follow'
  | 'mention'
  | 'repost'
  | 'message'
  | 'system'
  | 'verification'
  | 'achievement'
  | 'warning'
  | 'invite'
  | 'tag'
  | 'poll'
  | 'live'
  | 'trending';

export type NotificationTargetType = 
  | 'post'
  | 'comment'
  | 'user'
  | 'message'
  | 'group'
  | 'event'
  | 'poll'
  | 'live';

export interface NotificationMetadata {
  post?: {
    id: string;
    content: string;
    media?: string;
  };
  comment?: {
    id: string;
    content: string;
  };
  message?: {
    id: string;
    content: string;
  };
  group?: {
    id: string;
    name: string;
  };
  achievement?: {
    type: string;
    level: number;
    points: number;
  };
  link?: string;
  action?: string;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  inApp: boolean;
  types: Record<NotificationType, boolean>;
  quietHours?: {
    enabled: boolean;
    start: string;
    end: string;
  };
  mentionSettings: {
    everyone: boolean;
    followers: boolean;
    following: boolean;
  };
  groupSettings: {
    all: boolean;
    mentions: boolean;
    replies: boolean;
  };
}

export interface NotificationPreference {
  type: NotificationType;
  channel: 'email' | 'push' | 'inApp';
  enabled: boolean;
}

export interface NotificationBatch {
  notifications: Notification[];
  total: number;
  unreadCount: number;
  hasMore: boolean;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
  byDate: Record<string, number>;
}

export interface NotificationAction {
  id: string;
  type: 'dismiss' | 'read' | 'archive' | 'mute' | 'block';
  label: string;
  handler: (notification: Notification) => void;
}

export interface NotificationGroup {
  type: NotificationType;
  notifications: Notification[];
  count: number;
  timestamp: string;
}

export interface SystemNotification {
  id: string;
  type: 'system';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  action?: {
    label: string;
    url: string;
  };
  expiresAt?: string;
  createdAt: string;
}

export interface NotificationFilter {
  types: NotificationType[];
  readStatus: 'all' | 'read' | 'unread';
  dateRange: {
    start?: string;
    end?: string;
  };
  sortBy: 'date' | 'type' | 'priority';
  sortOrder: 'asc' | 'desc';
}