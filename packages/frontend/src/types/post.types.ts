export interface User {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  isVerified: boolean;
}

export interface Post {
  id: string;
  content: string;
  user: User;
  likes: number;
  comments: number;
  reposts: number;
  views: number;
  createdAt: string;
  updatedAt: string;
  media?: PostMedia[];
  tags: string[];
  mentions: string[];
  isLiked: boolean;
  isReposted: boolean;
  isBookmarked: boolean;
  isEdited: boolean;
  location?: {
    name: string;
    lat: number;
    lng: number;
  };
  privacy: 'public' | 'private' | 'followers';
  url: string;
}

export interface PostMedia {
  id: string;
  type: 'image' | 'video' | 'audio' | 'gif';
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  duration?: number;
  altText?: string;
}

export interface PostComment {
  id: string;
  content: string;
  user: User;
  postId: string;
  likes: number;
  replies: number;
  createdAt: string;
  updatedAt: string;
  isLiked: boolean;
  isEdited: boolean;
  parentId?: string;
  mentions: string[];
}

export interface PostLike {
  id: string;
  user: User;
  postId: string;
  createdAt: string;
}

export interface PostRepost {
  id: string;
  user: User;
  postId: string;
  createdAt: string;
  originalPost: Post;
}

export interface PostBookmark {
  id: string;
  user: User;
  postId: string;
  createdAt: string;
  post: Post;
}

export interface PostStats {
  impressions: number;
  engagements: number;
  reach: number;
  profileVisits: number;
  linkClicks: number;
  shareCount: number;
}

export interface PostCreateData {
  content: string;
  media?: File[];
  tags?: string[];
  mentions?: string[];
  location?: {
    name: string;
    lat: number;
    lng: number;
  };
  privacy?: 'public' | 'private' | 'followers';
  scheduledFor?: string;
}

export interface PostUpdateData {
  content?: string;
  tags?: string[];
  mentions?: string[];
  privacy?: 'public' | 'private' | 'followers';
}

export interface PostSearchResult {
  posts: Post[];
  total: number;
  hasMore: boolean;
}

export interface PostReport {
  id: string;
  reporter: User;
  reportedPost: Post;
  reason: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: string;
  updatedAt: string;
}

export interface TrendingPost extends Post {
  trendScore: number;
  position: number;
  movement: 'up' | 'down' | 'same';
}

export interface PostDraft {
  id: string;
  content: string;
  media: File[];
  tags: string[];
  mentions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PostSchedule {
  id: string;
  post: PostCreateData;
  scheduledFor: string;
  status: 'pending' | 'posted' | 'failed';
  createdAt: string;
  updatedAt: string;
}