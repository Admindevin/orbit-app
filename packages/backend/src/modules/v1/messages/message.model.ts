import { Schema, model, Document, Types } from 'mongoose';

export type MessageType = 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE' | 'LOCATION' | 'EVENT';
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  content: string;
  media?: {
    url: string;
    thumbnail?: string;
    fileName?: string;
    fileSize?: number;
    duration?: number;
    width?: number;
    height?: number;
  };
  replyTo?: Types.ObjectId;
  mentions: Types.ObjectId[];
  reactions: Map<string, string>; // userId -> emoji
  status: MessageStatus;
  edited: boolean;
  editedAt?: Date;
  deleted: boolean;
  deletedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
  conversationId: {
    type: Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  senderId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'LOCATION', 'EVENT'],
    required: true,
    default: 'TEXT'
  },
  content: {
    type: String,
    required: function(this: IMessage) {
      return this.type === 'TEXT';
    },
    maxlength: 2000,
    trim: true
  },
  media: {
    url: {
      type: String,
      default: null
    },
    thumbnail: {
      type: String,
      default: null
    },
    fileName: {
      type: String,
      default: null
    },
    fileSize: {
      type: Number,
      default: null
    },
    duration: {
      type: Number,
      default: null
    },
    width: {
      type: Number,
      default: null
    },
    height: {
      type: Number,
      default: null
    }
  },
  replyTo: {
    type: Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  mentions: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  reactions: {
    type: Map,
    of: String,
    default: {}
  },
  status: {
    type: String,
    enum: ['SENT', 'DELIVERED', 'READ', 'FAILED'],
    default: 'SENT',
    index: true
  },
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  deleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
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
      if (ret.deleted) {
        ret.content = 'This message was deleted';
        ret.media = null;
        ret.mentions = [];
        ret.reactions = {};
      }
      return ret;
    }
  }
});

// Indexes
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ 'reactions': 1 });
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for isExpired
messageSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Pre-save middleware to extract mentions
messageSchema.pre('save', function(next) {
  if (this.isModified('content') && this.type === 'TEXT') {
    // Extract mentions (assuming @username format)
    const mentionRegex = /@(\w+)/g;
    // This would typically be resolved to user IDs in the service layer
  }
  next();
});

// Static method to get messages by conversation
messageSchema.statics.findByConversation = function(conversationId: string, page: number = 1, limit: number = 50) {
  const skip = (page - 1) * limit;
  return this.find({ 
    conversationId, 
    deleted: false,
    expiresAt: { $gt: new Date() }
  })
  .populate('senderId', 'username firstName lastName avatar')
  .populate('replyTo', 'content senderId')
  .populate('mentions', 'username firstName lastName avatar')
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit);
};

// Static method to mark messages as read
messageSchema.statics.markAsRead = function(conversationId: string, userId: string) {
  return this.updateMany(
    { 
      conversationId, 
      senderId: { $ne: userId },
      status: { $in: ['SENT', 'DELIVERED'] }
    },
    { status: 'READ', updatedAt: new Date() }
  );
};

// Static method to get unread count
messageSchema.statics.getUnreadCount = function(conversationId: string, userId: string) {
  return this.countDocuments({ 
    conversationId, 
    senderId: { $ne: userId },
    status: { $in: ['SENT', 'DELIVERED'] },
    deleted: false
  });
};

export const Message = model<IMessage>('Message', messageSchema);