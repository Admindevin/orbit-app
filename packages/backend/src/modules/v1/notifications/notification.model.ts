import { Schema, model, Document, Types } from 'mongoose';

export type NotificationType = 
  | 'LIKE' 
  | 'COMMENT' 
  | 'FOLLOW' 
  | 'MENTION' 
  | 'SHARE' 
  | 'POST_APPROVAL' 
  | 'SYSTEM' 
  | 'MESSAGE' 
  | 'EVENT' 
  | 'ANNOUNCEMENT';

export type NotificationStatus = 'UNREAD' | 'READ' | 'ARCHIVED';

export interface INotification extends Document {
  userId: Types.ObjectId;
  fromUserId?: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  data?: {
    postId?: string;
    commentId?: string;
    conversationId?: string;
    entityId?: string;
    [key: string]: any;
  };
  status: NotificationStatus;
  isPushSent: boolean;
  pushSentAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  fromUserId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  type: {
    type: String,
    enum: ['LIKE', 'COMMENT', 'FOLLOW', 'MENTION', 'SHARE', 'POST_APPROVAL', 'SYSTEM', 'MESSAGE', 'EVENT', 'ANNOUNCEMENT'],
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200,
    trim: true
  },
  message: {
    type: String,
    required: true,
    maxlength: 500,
    trim: true
  },
  data: {
    type: Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['UNREAD', 'READ', 'ARCHIVED'],
    default: 'UNREAD',
    index: true
  },
  isPushSent: {
    type: Boolean,
    default: false
  },
  pushSentAt: {
    type: Date,
    default: null
  },
  expiresAt: {
    type: Date,
    default: null,
    index: true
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
notificationSchema.index({ userId: 1, status: 1 });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for isExpired
notificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Pre-save middleware to set default expiration
notificationSchema.pre('save', function(next) {
  if (!this.expiresAt) {
    // Default expiration: 30 days for most notifications
    const defaultExpiration = new Date();
    defaultExpiration.setDate(defaultExpiration.getDate() + 30);
    this.expiresAt = defaultExpiration;
  }
  next();
});

// Static method to get unread count for user
notificationSchema.statics.getUnreadCount = function(userId: string) {
  return this.countDocuments({ 
    userId, 
    status: 'UNREAD',
    expiresAt: { $gt: new Date() }
  });
};

// Static method to mark all as read
notificationSchema.statics.markAllAsRead = function(userId: string) {
  return this.updateMany(
    { userId, status: 'UNREAD' },
    { status: 'READ', updatedAt: new Date() }
  );
};

// Static method to cleanup expired notifications
notificationSchema.statics.cleanupExpired = function() {
  return this.deleteMany({ expiresAt: { $lt: new Date() } });
};

// Static method to get notifications by type
notificationSchema.statics.getByType = function(userId: string, type: NotificationType, limit: number = 20) {
  return this.find({ 
    userId, 
    type,
    expiresAt: { $gt: new Date() }
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('fromUserId', 'username firstName lastName avatar');
};

export const Notification = model<INotification>('Notification', notificationSchema);