export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  dateOfBirth?: Date;
  phoneNumber?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  lastActiveAt?: Date;
  preferences: UserPreferences;
  metadata?: Record<string, any>;
}

export interface UserPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  smsNotifications: boolean;
  language: string;
  theme: 'light' | 'dark' | 'auto';
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  privacy: PrivacySettings;
}

export interface PrivacySettings {
  profile: 'public' | 'friends' | 'private';
  posts: 'public' | 'friends' | 'private';
  messages: 'friends' | 'mutual' | 'none';
  onlineStatus: 'everyone' | 'friends' | 'none';
  location: 'everyone' | 'friends' | 'none';
}

export type UserRole = 'admin' | 'moderator' | 'user' | 'guest' | 'bot';
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'banned' | 'deleted';

export interface UserProfile extends User {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
  isBlocked: boolean;
  isBlockingYou: boolean;
  mutualFriendsCount: number;
  relationshipStatus?: 'single' | 'married' | 'relationship' | 'complicated';
}

export interface UserStats {
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalViews: number;
  engagementRate: number;
  followerGrowth: number[];
  postFrequency: number;
  averageEngagement: number;
}

export interface UserSession {
  id: string;
  userId: string;
  deviceId: string;
  deviceName: string;
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'other';
  os: string;
  browser: string;
  ipAddress: string;
  location?: GeoLocation;
  userAgent: string;
  isCurrent: boolean;
  lastActive: Date;
  expiresAt: Date;
  createdAt: Date;
}

export interface GeoLocation {
  country: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
  twoFactorCode?: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  agreeToTerms: boolean;
  agreeToPrivacy: boolean;
  marketingEmails: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
  requiresTwoFactor?: boolean;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  password: string;
}

export interface UserUpdateData {
  firstName?: string;
  lastName?: string;
  bio?: string;
  avatar?: string;
  phoneNumber?: string;
  dateOfBirth?: Date;
  website?: string;
  location?: string;
  occupation?: string;
  education?: string;
  relationshipStatus?: string;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
}

export interface EmailChangeData {
  currentPassword: string;
  newEmail: string;
}

export interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface SocialProfile {
  provider: 'google' | 'facebook' | 'twitter' | 'apple' | 'github';
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export interface UserSearchResult {
  users: UserProfile[];
  total: number;
  page: number;
  limit: number;
}

export interface UserActivity {
  type: 'login' | 'logout' | 'post' | 'comment' | 'like' | 'share' | 'follow' | 'message';
  timestamp: Date;
  data?: Record<string, any>;
}

export interface UserReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'fake_account' | 'underage' | 'other';
export type ReportStatus = 'pending' | 'investigating' | 'resolved' | 'dismissed';