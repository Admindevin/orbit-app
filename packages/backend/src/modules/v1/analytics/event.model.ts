import { Schema, model, Document, Types } from 'mongoose';

export type EventType = 
  | 'USER_SIGNUP'
  | 'USER_LOGIN'
  | 'USER_LOGOUT'
  | 'POST_CREATED'
  | 'POST_LIKED'
  | 'POST_SHARED'
  | 'COMMENT_CREATED'
  | 'FOLLOW_CREATED'
  | 'MESSAGE_SENT'
  | 'AD_IMPRESSION'
  | 'AD_CLICK'
  | 'AD_CONVERSION'
  | 'SEARCH_PERFORMED'
  | 'NOTIFICATION_SENT'
  | 'PAGE_VIEW'
  | 'SESSION_START'
  | 'SESSION_END'
  | 'ERROR_OCCURRED'
  | 'PERFORMANCE_METRIC';

export interface IAnalyticsEvent extends Document {
  eventType: EventType;
  userId?: Types.ObjectId;
  sessionId?: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
  properties: {
    [key: string]: any;
  };
  location?: {
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  deviceInfo?: {
    type?: string;
    brand?: string;
    model?: string;
    os?: string;
    osVersion?: string;
    browser?: string;
    browserVersion?: string;
  };
  appVersion?: string;
  isAnonymous: boolean;
  processed: boolean;
  processedAt?: Date;
}

const analyticsEventSchema = new Schema<IAnalyticsEvent>({
  eventType: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  sessionId: {
    type: String,
    default: null,
    index: true
  },
  deviceId: {
    type: String,
    default: null,
    index: true
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  properties: {
    type: Schema.Types.Mixed,
    default: {}
  },
  location: {
    country: String,
    region: String,
    city: String,
    latitude: Number,
    longitude: Number
  },
  deviceInfo: {
    type: {
      type: String,
      enum: ['desktop', 'mobile', 'tablet', 'other']
    },
    brand: String,
    model: String,
    os: String,
    osVersion: String,
    browser: String,
    browserVersion: String
  },
  appVersion: {
    type: String,
    default: null
  },
  isAnonymous: {
    type: Boolean,
    default: false,
    index: true
  },
  processed: {
    type: Boolean,
    default: false,
    index: true
  },
  processedAt: {
    type: Date,
    default: null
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

// Indexes for common queries
analyticsEventSchema.index({ eventType: 1, timestamp: 1 });
analyticsEventSchema.index({ userId: 1, eventType: 1 });
analyticsEventSchema.index({ sessionId: 1, timestamp: 1 });
analyticsEventSchema.index({ timestamp: -1 });
analyticsEventSchema.index({ processed: 1, timestamp: 1 });

// Compound index for user behavior analysis
analyticsEventSchema.index({ userId: 1, eventType: 1, timestamp: 1 });

// Text index for property search
analyticsEventSchema.index({ 'properties.$**': 'text' });

// Static method to get event counts by type
analyticsEventSchema.statics.getEventCounts = function(
  startDate: Date,
  endDate: Date,
  eventTypes?: EventType[]
) {
  const match: any = {
    timestamp: { $gte: startDate, $lte: endDate }
  };

  if (eventTypes && eventTypes.length > 0) {
    match.eventType = { $in: eventTypes };
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$eventType',
        count: { $sum: 1 },
        uniqueUsers: { $addToSet: '$userId' }
      }
    },
    {
      $project: {
        eventType: '$_id',
        count: 1,
        uniqueUsers: { $size: '$uniqueUsers' }
      }
    }
  ]);
};

// Static method to get user activity timeline
analyticsEventSchema.statics.getUserActivity = function(
  userId: string,
  startDate: Date,
  endDate: Date,
  limit: number = 100
) {
  return this.find({
    userId,
    timestamp: { $gte: startDate, $lte: endDate }
  })
  .sort({ timestamp: -1 })
  .limit(limit)
  .select('eventType timestamp properties -_id');
};

// Static method to get session events
analyticsEventSchema.statics.getSessionEvents = function(
  sessionId: string
) {
  return this.find({ sessionId })
    .sort({ timestamp: 1 })
    .select('eventType timestamp properties -_id');
};

// Static method to cleanup old processed events
analyticsEventSchema.statics.cleanupProcessedEvents = function(
  olderThanDays: number = 30
) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  return this.deleteMany({
    processed: true,
    timestamp: { $lt: cutoffDate }
  });
};

export const AnalyticsEvent = model<IAnalyticsEvent>('AnalyticsEvent', analyticsEventSchema);