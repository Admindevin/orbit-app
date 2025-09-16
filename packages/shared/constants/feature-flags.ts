export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  type: 'boolean' | 'percentage' | 'targeted' | 'gradual';
  targetUsers?: string[];
  targetGroups?: string[];
  targetEnvironments?: string[];
  percentage?: number;
  environments: string[];
  startDate?: Date;
  endDate?: Date;
  metadata?: Record<string, any>;
}

export interface FeatureFlagContext {
  userId?: string;
  userGroups: string[];
  environment: string;
  location?: string;
  device?: string;
  platform?: string;
  version?: string;
}

export const FEATURE_FLAGS: FeatureFlag[] = [
  {
    key: 'social_login',
    name: 'Social Login',
    description: 'Enable login with social media accounts',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
    metadata: {
      providers: ['google', 'facebook', 'twitter', 'apple', 'github']
    },
  },
  {
    key: 'dark_mode',
    name: 'Dark Mode',
    description: 'Enable dark theme for the application',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
  },
  {
    key: 'video_upload',
    name: 'Video Upload',
    description: 'Enable video upload functionality',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
    metadata: {
      maxDuration: 300, // 5 minutes
      maxSize: 50 * 1024 * 1024, // 50MB
      supportedFormats: ['mp4', 'mov', 'avi', 'webm']
    },
  },
  {
    key: 'live_streaming',
    name: 'Live Streaming',
    description: 'Enable live streaming functionality',
    enabled: false,
    type: 'boolean',
    environments: ['development', 'staging'],
    metadata: {
      maxDuration: 3600, // 1 hour
      maxViewers: 1000,
      recording: true
    },
  },
  {
    key: 'stories',
    name: 'Stories',
    description: 'Enable stories feature',
    enabled: false,
    type: 'boolean',
    environments: ['development'],
    metadata: {
      duration: 24 * 60 * 60 * 1000, // 24 hours
      maxLength: 15, // seconds
      filters: true,
      stickers: true
    },
  },
  {
    key: 'ai_suggestions',
    name: 'AI Suggestions',
    description: 'Enable AI-powered content suggestions',
    enabled: true,
    type: 'percentage',
    percentage: 30,
    environments: ['development', 'staging', 'production'],
    metadata: {
      model: 'gpt-4',
      maxSuggestions: 5,
      personalization: true
    },
  },
  {
    key: 'premium_features',
    name: 'Premium Features',
    description: 'Enable premium features for selected users',
    enabled: true,
    type: 'targeted',
    targetUsers: ['premium'],
    targetGroups: ['beta_testers', 'early_adopters'],
    environments: ['development', 'staging', 'production'],
    metadata: {
      price: 9.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
  },
  {
    key: 'multi_language',
    name: 'Multi-language Support',
    description: 'Enable multiple language support',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
    metadata: {
      languages: ['en', 'es', 'fr', 'de', 'zh', 'ja'],
      autoDetect: true,
      fallback: 'en'
    },
  },
  {
    key: 'push_notifications',
    name: 'Push Notifications',
    description: 'Enable push notifications',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
    metadata: {
      providers: ['fcm', 'apns', 'webpush'],
      categories: ['social', 'marketing', 'transactional']
    },
  },
  {
    key: 'advanced_analytics',
    name: 'Advanced Analytics',
    description: 'Enable advanced analytics dashboard',
    enabled: false,
    type: 'boolean',
    environments: ['development'],
    metadata: {
      retention: 365, // days
      realTime: true,
      export: true
    },
  },
  {
    key: 'voice_messages',
    name: 'Voice Messages',
    description: 'Enable voice message recording and playback',
    enabled: true,
    type: 'percentage',
    percentage: 50,
    environments: ['development', 'staging', 'production'],
    metadata: {
      maxDuration: 120, // seconds
      format: 'mp3',
      quality: 'high'
    },
  },
  {
    key: 'ar_filters',
    name: 'AR Filters',
    description: 'Enable augmented reality filters for camera',
    enabled: false,
    type: 'targeted',
    targetGroups: ['beta_testers'],
    environments: ['development'],
    metadata: {
      platforms: ['ios', 'android'],
      requires: ['camera', 'accelerometer', 'gyroscope']
    },
  },
  {
    key: 'crypto_wallet',
    name: 'Crypto Wallet',
    description: 'Enable cryptocurrency wallet functionality',
    enabled: false,
    type: 'boolean',
    environments: ['development'],
    metadata: {
      currencies: ['BTC', 'ETH', 'USDC'],
      network: 'mainnet',
      security: 'multisig'
    },
  },
  {
    key: 'marketplace',
    name: 'Marketplace',
    description: 'Enable buying and selling of goods',
    enabled: true,
    type: 'gradual',
    percentage: 10,
    environments: ['development', 'staging', 'production'],
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-06-30'),
    metadata: {
      categories: ['digital', 'physical', 'services'],
      paymentMethods: ['card', 'paypal', 'crypto'],
      fees: 2.5 // percentage
    },
  },
  {
    key: 'group_video_calls',
    name: 'Group Video Calls',
    description: 'Enable group video calling functionality',
    enabled: true,
    type: 'targeted',
    targetGroups: ['premium', 'beta_testers'],
    environments: ['development', 'staging', 'production'],
    metadata: {
      maxParticipants: 8,
      recording: true,
      screenShare: true
    },
  },
  {
    key: 'content_moderation',
    name: 'Content Moderation',
    description: 'Enable AI-powered content moderation',
    enabled: true,
    type: 'boolean',
    environments: ['development', 'staging', 'production'],
    metadata: {
      models: ['nsfw', 'hate_speech', 'spam'],
      accuracy: 0.95,
      realTime: true
    },
  },
  {
    key: 'offline_mode',
    name: 'Offline Mode',
    description: 'Enable offline functionality',
    enabled: false,
    type: 'boolean',
    environments: ['development'],
    metadata: {
      syncInterval: 300, // seconds
      storageLimit: 100 * 1024 * 1024, // 100MB
      conflictResolution: 'server_wins'
    },
  },
];

export const isFeatureEnabled = (
  key: string, 
  context: FeatureFlagContext
): boolean => {
  const flag = FEATURE_FLAGS.find(f => f.key === key);
  
  if (!flag || !flag.enabled) {
    return false;
  }

  // Check environment
  if (!flag.environments.includes(context.environment)) {
    return false;
  }

  // Check date range
  const now = new Date();
  if (flag.startDate && now < flag.startDate) {
    return false;
  }
  if (flag.endDate && now > flag.endDate) {
    return false;
  }

  // Check feature flag type
  switch (flag.type) {
    case 'boolean':
      return true;
    
    case 'percentage':
      if (!context.userId) return false;
      // Consistent hash-based percentage calculation
      const userHash = hashCode(context.userId + key);
      return (userHash % 100) < (flag.percentage || 0);
    
    case 'targeted':
      if (context.userId && flag.targetUsers?.includes(context.userId)) {
        return true;
      }
      if (flag.targetGroups?.some(group => context.userGroups.includes(group))) {
        return true;
      }
      return false;
    
    case 'gradual':
      if (!context.userId) return false;
      // Time-based gradual rollout
      if (flag.startDate && flag.endDate) {
        const totalDuration = flag.endDate.getTime() - flag.startDate.getTime();
        const elapsed = now.getTime() - flag.startDate.getTime();
        const progress = Math.min(1, elapsed / totalDuration);
        const targetPercentage = progress * (flag.percentage || 100);
        
        const userHash = hashCode(context.userId + key);
        return (userHash % 100) < targetPercentage;
      }
      return false;
    
    default:
      return false;
  }
};

export const getEnabledFeatures = (context: FeatureFlagContext): string[] => {
  return FEATURE_FLAGS
    .filter(flag => isFeatureEnabled(flag.key, context))
    .map(flag => flag.key);
};

export const getFeatureFlag = (key: string): FeatureFlag | undefined => {
  return FEATURE_FLAGS.find(f => f.key === key);
};

export const updateFeatureFlag = (key: string, updates: Partial<FeatureFlag>): boolean => {
  const flagIndex = FEATURE_FLAGS.findIndex(f => f.key === key);
  if (flagIndex === -1) return false;
  
  FEATURE_FLAGS[flagIndex] = { ...FEATURE_FLAGS[flagIndex], ...updates };
  return true;
};

export const createFeatureFlag = (flag: FeatureFlag): boolean => {
  if (FEATURE_FLAGS.some(f => f.key === flag.key)) {
    return false;
  }
  
  FEATURE_FLAGS.push(flag);
  return true;
};

export const deleteFeatureFlag = (key: string): boolean => {
  const flagIndex = FEATURE_FLAGS.findIndex(f => f.key === key);
  if (flagIndex === -1) return false;
  
  FEATURE_FLAGS.splice(flagIndex, 1);
  return true;
};

// Simple hash function for consistent results
const hashCode = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

// Feature flag manager class
export class FeatureFlagManager {
  private static instance: FeatureFlagManager;
  private flags: Map<string, FeatureFlag>;
  private context: FeatureFlagContext;

  private constructor() {
    this.flags = new Map();
    this.context = {
      userGroups: [],
      environment: process.env.NODE_ENV || 'development',
    };
    
    // Initialize with default flags
    FEATURE_FLAGS.forEach(flag => {
      this.flags.set(flag.key, flag);
    });
  }

  static getInstance(): FeatureFlagManager {
    if (!FeatureFlagManager.instance) {
      FeatureFlagManager.instance = new FeatureFlagManager();
    }
    return FeatureFlagManager.instance;
  }

  setContext(context: Partial<FeatureFlagContext>): void {
    this.context = { ...this.context, ...context };
  }

  isEnabled(key: string): boolean {
    const flag = this.flags.get(key);
    return flag ? isFeatureEnabled(key, this.context) : false;
  }

  getFlag(key: string): FeatureFlag | undefined {
    return this.flags.get(key);
  }

  getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  getEnabledFlags(): string[] {
    return Array.from(this.flags.values())
      .filter(flag => isFeatureEnabled(flag.key, this.context))
      .map(flag => flag.key);
  }

  updateFlag(key: string, updates: Partial<FeatureFlag>): boolean {
    const flag = this.flags.get(key);
    if (!flag) return false;
    
    this.flags.set(key, { ...flag, ...updates });
    return true;
  }

  addFlag(flag: FeatureFlag): boolean {
    if (this.flags.has(flag.key)) return false;
    
    this.flags.set(flag.key, flag);
    return true;
  }

  removeFlag(key: string): boolean {
    return this.flags.delete(key);
  }

  // Bulk operations
  importFlags(flags: FeatureFlag[]): void {
    flags.forEach(flag => {
      this.flags.set(flag.key, flag);
    });
  }

  exportFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  // Reset to defaults
  reset(): void {
    this.flags.clear();
    FEATURE_FLAGS.forEach(flag => {
      this.flags.set(flag.key, flag);
    });
  }
}

// Initialize the feature flag manager
export const featureFlagManager = FeatureFlagManager.getInstance();