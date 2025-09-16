export interface Ad {
  id: string;
  title: string;
  description: string;
  image: string;
  url: string;
  type: AdType;
  placement: AdPlacement;
  target: AdTarget;
  budget: number;
  spent: number;
  status: AdStatus;
  impressions: number;
  clicks: number;
  ctr: number;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type AdType = 'banner' | 'interstitial' | 'rewarded' | 'native';
export type AdPlacement = 'home' | 'feed' | 'profile' | 'search' | 'sidebar';
export type AdStatus = 'draft' | 'pending' | 'active' | 'paused' | 'completed' | 'rejected';

export interface AdTarget {
  ageRange?: [number, number];
  genders?: Gender[];
  locations?: string[];
  interests?: string[];
  behaviors?: string[];
  devices?: DeviceType[];
  os?: string[];
  languages?: string[];
}

export type Gender = 'male' | 'female' | 'other';
export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export interface AdMetrics {
  impressions: number;
  clicks: number;
  ctr: number;
  conversions: number;
  conversionRate: number;
  spend: number;
  cpm: number;
  cpc: number;
  roi: number;
}

export interface CreateAdData {
  title: string;
  description: string;
  image: File;
  url: string;
  type: AdType;
  placement: AdPlacement;
  target: AdTarget;
  budget: number;
  startDate: Date;
  endDate: Date;
}

export interface UpdateAdData {
  title?: string;
  description?: string;
  image?: File;
  url?: string;
  target?: AdTarget;
  budget?: number;
  status?: AdStatus;
}

export interface AdFilter {
  type?: AdType;
  placement?: AdPlacement;
  status?: AdStatus;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
}

export interface AdReport {
  id: string;
  adId: string;
  reporterId: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: Date;
  resolvedAt?: Date;
}

export interface AdAnalytics {
  date: Date;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
}