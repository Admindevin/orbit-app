export interface Post {
  id: string;
  author: User;
  content: string;
  media?: Media[];
  tags: string[];
  mentions: string[];
  privacy: PostPrivacy;
  location?: Location;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isEdited: boolean;
  isPinned: boolean;
  editedAt?: Date;
  scheduledAt?: Date;
  pinnedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}

export interface Media {
  id: string;
  type: MediaType;
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  duration?: number;
  caption?: string;
  altText?: string;
  fileSize?: number;
  format?: string;
}

export type MediaType = 'image' | 'video' | 'audio' | 'document' | 'gif' | 'sticker';

export interface Location {
  name: string;
  address?: string;
  lat: number;
  lng: number;
  placeId?: string;
  city?: string;
  country?: string;
}

export type PostPrivacy = 'public' | 'friends' | 'only_me' | 'custom';

export interface CreatePostData {
  content: string;
  media?: File[];
  tags?: string[];
  mentions?: string[];
  privacy?: PostPrivacy;
  location?: Location;
  scheduledAt?: Date;
  allowComments?: boolean;
  allowSharing?: boolean;
}

export interface UpdatePostData {
  content?: string;
  tags?: string[];
  mentions?: string[];
  privacy?: PostPrivacy;
  location?: Location;
  allowComments?: boolean;
  allowSharing?: boolean;
}

export interface PostStats {
  views: number;
  engagements: number;
  reach: number;
  shares: number;
  likes: number;
  comments: number;
  clickThroughRate: number;
  impressionCount: number;
  uniqueViewers: number;
  demographicData: DemographicData;
}

export interface DemographicData {
  ageGroups: Record<string, number>;
  genders: Record<string, number>;
  locations: Record<string, number>;
  devices: Record<string, number>;
}

export interface PostFilter {
  authorId?: string;
  tags?: string[];
  privacy?: PostPrivacy;
  dateFrom?: Date;
  dateTo?: Date;
  sortBy?: 'createdAt' | 'likesCount' | 'commentsCount' | 'viewsCount' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  search?: string;
  followingOnly?: boolean;
  trending?: boolean;
}

export interface PostReport {
  id: string;
  postId: string;
  reporterId: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export interface PostEngagement {
  likes: User[];
  comments: Comment[];
  shares: Share[];
}

export interface Share {
  id: string;
  userId: string;
  postId: string;
  message?: string;
  createdAt: Date;
}

export interface TrendingPost extends Post {
  trendScore: number;
  rank: number;
  growthRate: number;
}

export interface PostRecommendation {
  post: Post;
  score: number;
  reason: string[];
}

export interface PostDraft {
  id: string;
  content: string;
  media?: Media[];
  tags: string[];
  mentions: string[];
  privacy: PostPrivacy;
  location?: Location;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScheduledPost {
  id: string;
  post: Post;
  scheduledAt: Date;
  status: 'pending' | 'processing' | 'published' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}