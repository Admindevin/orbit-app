import { Schema, model, Document, Types } from 'mongoose';

export type AdType = 'IMAGE' | 'VIDEO' | 'CAROUSEL' | 'TEXT';
export type AdStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAUSED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type AdTargeting = {
  ageRange?: { min: number; max: number };
  genders?: string[];
  locations?: string[];
  interests?: string[];
  behaviors?: string[];
  languages?: string[];
  devices?: string[];
  operatingSystems?: string[];
  customAudiences?: string[];
  excludedAudiences?: string[];
};

export interface IAd extends Document {
  advertiserId: Types.ObjectId;
  title: string;
  description: string;
  type: AdType;
  media: {
    images?: string[];
    video?: string;
    thumbnail?: string;
    duration?: number;
  };
  destinationUrl: string;
  status: AdStatus;
  targeting: AdTargeting;
  budget: {
    total: number;
    spent: number;
    daily: number;
    currency: string;
  };
  schedule: {
    startDate: Date;
    endDate?: Date;
    daysOfWeek?: number[];
    hoursOfDay?: number[];
  };
  metrics: {
    impressions: number;
    clicks: number;
    conversions: number;
    ctr: number;
    cpc: number;
    cpm: number;
    conversionRate: number;
  };
  isActive: boolean;
  approvalNotes?: string;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const adSchema = new Schema<IAd>({
  advertiserId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 100,
    trim: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 500,
    trim: true
  },
  type: {
    type: String,
    enum: ['IMAGE', 'VIDEO', 'CAROUSEL', 'TEXT'],
    required: true
  },
  media: {
    images: [{
      type: String,
      default: []
    }],
    video: {
      type: String,
      default: null
    },
    thumbnail: {
      type: String,
      default: null
    },
    duration: {
      type: Number,
      default: null
    }
  },
  destinationUrl: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^(https?:\/\/)/.test(v);
      },
      message: 'Destination URL must be a valid HTTP/HTTPS URL'
    }
  },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'PAUSED', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
    default: 'PENDING',
    index: true
  },
  targeting: {
    ageRange: {
      min: { type: Number, min: 13, max: 100 },
      max: { type: Number, min: 13, max: 100 }
    },
    genders: [String],
    locations: [String],
    interests: [String],
    behaviors: [String],
    languages: [String],
    devices: [String],
    operatingSystems: [String],
    customAudiences: [String],
    excludedAudiences: [String]
  },
  budget: {
    total: {
      type: Number,
      required: true,
      min: 0
    },
    spent: {
      type: Number,
      default: 0,
      min: 0
    },
    daily: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      enum: ['USD', 'EUR', 'GBP', 'INR']
    }
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      default: null
    },
    daysOfWeek: [{
      type: Number,
      min: 0,
      max: 6
    }],
    hoursOfDay: [{
      type: Number,
      min: 0,
      max: 23
    }]
  },
  metrics: {
    impressions: {
      type: Number,
      default: 0,
      min: 0
    },
    clicks: {
      type: Number,
      default: 0,
      min: 0
    },
    conversions: {
      type: Number,
      default: 0,
      min: 0
    },
    ctr: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    cpc: {
      type: Number,
      default: 0,
      min: 0
    },
    cpm: {
      type: Number,
      default: 0,
      min: 0
    },
    conversionRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  isActive: {
    type: Boolean,
    default: false,
    index: true
  },
  approvalNotes: {
    type: String,
    default: null,
    maxlength: 1000
  },
  rejectionReason: {
    type: String,
    default: null,
    maxlength: 1000
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes
adSchema.index({ advertiserId: 1, status: 1 });
adSchema.index({ status: 1, isActive: 1 });
adSchema.index({ 'schedule.startDate': 1, 'schedule.endDate': 1 });
adSchema.index({ createdAt: -1 });
adSchema.index({ 'targeting.locations': 1 });
adSchema.index({ 'targeting.interests': 1 });

// Virtual for remaining budget
adSchema.virtual('budget.remaining').get(function() {
  return this.budget.total - this.budget.spent;
});

// Virtual for daily budget remaining
adSchema.virtual('budget.dailyRemaining').get(function() {
  const today = new Date();
  const todaySpent = 0; // This would be calculated from daily spending records
  return this.budget.daily - todaySpent;
});

// Virtual for isScheduled
adSchema.virtual('isScheduled').get(function() {
  const now = new Date();
  return this.schedule.startDate <= now && 
         (!this.schedule.endDate || this.schedule.endDate >= now);
});

// Pre-save middleware to update metrics
adSchema.pre('save', function(next) {
  // Calculate CTR
  if (this.metrics.impressions > 0) {
    this.metrics.ctr = (this.metrics.clicks / this.metrics.impressions) * 100;
  }

  // Calculate CPC
  if (this.metrics.clicks > 0) {
    this.metrics.cpc = this.budget.spent / this.metrics.clicks;
  }

  // Calculate CPM
  if (this.metrics.impressions > 0) {
    this.metrics.cpm = (this.budget.spent / this.metrics.impressions) * 1000;
  }

  // Calculate conversion rate
  if (this.metrics.clicks > 0) {
    this.metrics.conversionRate = (this.metrics.conversions / this.metrics.clicks) * 100;
  }

  // Update isActive based on status and schedule
  this.isActive = this.status === 'ACTIVE' && this.isScheduled;

  next();
});

// Static method to get ads by status
adSchema.statics.findByStatus = function(status: AdStatus, page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;
  return this.find({ status })
    .populate('advertiserId', 'username companyName email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to get active ads for targeting
adSchema.statics.findActiveForTargeting = function(targeting: Partial<AdTargeting>) {
  return this.find({
    status: 'ACTIVE',
    isActive: true,
    'budget.spent': { $lt: this.budget.total },
    'schedule.startDate': { $lte: new Date() },
    $or: [
      { 'schedule.endDate': null },
      { 'schedule.endDate': { $gte: new Date() } }
    ]
  })
  .populate('advertiserId', 'username companyName')
  .sort({ 'metrics.ctr': -1, 'budget.daily': -1 });
};

// Static method to get advertiser stats
adSchema.statics.getAdvertiserStats = function(advertiserId: string) {
  return this.aggregate([
    { $match: { advertiserId: new Types.ObjectId(advertiserId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalSpent: { $sum: '$budget.spent' },
        totalImpressions: { $sum: '$metrics.impressions' },
        totalClicks: { $sum: '$metrics.clicks' },
        totalConversions: { $sum: '$metrics.conversions' }
      }
    }
  ]);
};

export const Ad = model<IAd>('Ad', adSchema);