export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  website?: string;
  location?: string;
  followers: number;
  following: number;
  posts: number;
  isVerified: boolean;
  isPrivate: boolean;
  isFollowing?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends User {
  isOwnProfile?: boolean;
  socialLinks?: {
    twitter?: string;
    instagram?: string;
    facebook?: string;
    linkedin?: string;
  };
  privacySettings?: {
    profileVisibility: 'public' | 'private' | 'followers';
    messagePrivacy: 'everyone' | 'followers' | 'none';
    tagPrivacy: 'everyone' | 'followers' | 'none';
  };
  notificationSettings?: {
    email: boolean;
    push: boolean;
    inApp: boolean;
    types: {
      like: boolean;
      comment: boolean;
      follow: boolean;
      mention: boolean;
      repost: boolean;
      message: boolean;
      system: boolean;
    };
  };
}

export interface UserStats {
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalReposts: number;
  engagementRate: number;
  followerGrowth: number[];
  topPosts: string[];
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  contentPreferences: {
    showSensitiveContent: boolean;
    autoPlayMedia: boolean;
    reduceAnimations: boolean;
  };
  accessibility: {
    highContrast: boolean;
    reducedMotion: boolean;
    largeText: boolean;
  };
}

export interface FollowRelationship {
  id: string;
  follower: User;
  following: User;
  createdAt: string;
}

export interface UserSearchResult {
  users: User[];
  total: number;
  hasMore: boolean;
}

export interface UserRegistrationData {
  username: string;
  email: string;
  password: string;
  fullName: string;
  acceptTerms: boolean;
  newsletter?: boolean;
}

export interface UserUpdateData {
  fullName?: string;
  bio?: string;
  website?: string;
  location?: string;
  avatar?: File;
  coverPhoto?: File;
}

export interface UserAuth {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface UserSession {
  id: string;
  userId: string;
  device: string;
  browser: string;
  ip: string;
  location: string;
  lastActive: string;
  createdAt: string;
}

export interface UserActivity {
  type: 'login' | 'logout' | 'post' | 'like' | 'comment' | 'follow';
  timestamp: string;
  details: any;
}

export interface UserReport {
  id: string;
  reporter: User;
  reportedUser: User;
  reason: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: string;
  updatedAt: string;
}

export interface UserBlock {
  id: string;
  blocker: User;
  blockedUser: User;
  createdAt: string;
}

export interface UserVerification {
  id: string;
  user: User;
  status: 'pending' | 'verified' | 'rejected';
  documentType: 'id_card' | 'passport' | 'driver_license';
  documentUrl: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}