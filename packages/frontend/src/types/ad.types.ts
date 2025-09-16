export interface Advertiser {
  id: string;
  name: string;
  logo?: string;
  website: string;
  description?: string;
  verified: boolean;
  category: string;
  contactEmail: string;
  contactPhone?: string;
}

export interface AdCampaign {
  id: string;
  advertiserId: string;
  name: string;
  description?: string;
  budget: number;
  spent: number;
  status: 'active' | 'paused' | 'completed' | 'pending';
  startDate: string;
  endDate: string;
  target: AdTarget;
  creatives: AdCreative[];
  metrics: AdMetrics;
  createdAt: string;
  updatedAt: string;
}

export interface AdCreative {
  id: string;
  type: 'image' | 'video' | 'carousel' | 'story';
  title: string;
  description?: string;
  media: AdMedia[];
  callToAction: string;
  destinationUrl: string;
  trackingUrl?: string;
  variations: AdVariation[];
  status: 'active' | 'paused' | 'archived';
}

export interface AdMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  altText?: string;
  duration?: number;
  width: number;
  height: number;
}

export interface AdVariation {
  id: string;
  title: string;
  description?: string;
  media: AdMedia;
  callToAction: string;
  performance: AdPerformance;
}

export interface AdTarget {
  demographics: {
    age: {
      min: number;
      max: number;
    };
    gender: ('male' | 'female' | 'other')[];
    locations: string[];
    languages: string[];
  };
  interests: string[];
  behaviors: string[];
  devices: ('mobile' | 'desktop' | 'tablet')[];
  platforms: ('web' | 'ios' | 'android')[];
  customAudiences: string[];
  excludedAudiences: string[];
  budgetPacing: 'standard' | 'accelerated';
}

export interface AdMetrics {
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  reach: number;
  frequency: number;
  engagement: number;
  videoViews: number;
  completionRate: number;
}

export interface AdPerformance {
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
}

export interface AdPlacement {
  id: string;
  name: string;
  type: 'feed' | 'story' | 'search' | 'profile' | 'message';
  position: 'top' | 'middle' | 'bottom' | 'side';
  format: 'banner' | 'interstitial' | 'native' | 'rewarded';
  dimensions: {
    width: number;
    height: number;
  };
  supportedMedia: ('image' | 'video' | 'carousel')[];
  maxDuration?: number;
  refreshRate: number;
}

export interface AdBid {
  id: string;
  campaignId: string;
  placementId: string;
  bidAmount: number;
  winAmount?: number;
  status: 'won' | 'lost' | 'pending';
  timestamp: string;
  metrics: AdMetrics;
}

export interface AdReport {
  id: string;
  reporter: string;
  adId: string;
  reason: string;
  description?: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface AdPolicy {
  id: string;
  category: string;
  restrictions: string[];
  requirements: string[];
  prohibitedContent: string[];
  ageRestrictions: string[];
  geographicRestrictions: string[];
  reviewProcess: string;
  appealProcess: string;
}

export interface AdAnalytics {
  date: string;
  metrics: AdMetrics;
  breakdown: {
    byPlatform: Record<string, AdMetrics>;
    byLocation: Record<string, AdMetrics>;
    byDemographic: Record<string, AdMetrics>;
    byCreative: Record<string, AdMetrics>;
  };
}

export interface AdSchedule {
  id: string;
  campaignId: string;
  startTime: string;
  endTime: string;
  days: number[];
  timezone: string;
  status: 'active' | 'paused';
  createdAt: string;
  updatedAt: string;
}