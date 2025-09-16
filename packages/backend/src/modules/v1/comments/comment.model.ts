import { Schema, model, Document, Types } from 'mongoose';

export interface IComment extends Document {
  userId: Types.ObjectId;
  postId: Types.ObjectId;
  parentCommentId?: Types.ObjectId;
  content: string;
  media?: {
    type: 'image' | 'video' | 'gif';
    url: string;
    thumbnail?: string;
    width?: number;
    height?: number;
  };
  mentions: Types.ObjectId[];
  isEdited: boolean;
  editedAt?: Date;
  stats: {
    likes: number;
    replies: number;
  };
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: 'Post',
    required: true,
    index: true
  },
  parentCommentId: {
    type: Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
    index: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000,
    trim: true
  },
  media: {
    type: {
      type: String,
      enum: ['image', 'video', 'gif'],
      default: null
    },
    url: {
      type: String,
      default: null
    },
    thumbnail: {
      type: String,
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
  mentions: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  stats: {
    likes: {
      type: Number,
      default: 0,
      min: 0
    },
    replies: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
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

// Indexes
commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ userId: 1, createdAt: -1 });
commentSchema.index({ parentCommentId: 1, createdAt: -1 });
commentSchema.index({ createdAt: -1 });

// Virtual for thread depth
commentSchema.virtual('depth').get(function() {
  return this.parentCommentId ? 1 : 0;
});

// Pre-save middleware to extract mentions
commentSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // Extract mentions (assuming @username format)
    const mentionRegex = /@(\w+)/g;
    // This would typically be resolved to user IDs in the service layer
  }
  next();
});

// Static method to find comments by post
commentSchema.statics.findByPostId = function(postId: string, page: number = 1, limit: number = 50) {
  const skip = (page - 1) * limit;
  return this.find({ 
    postId,
    parentCommentId: null,
    isDeleted: false 
  })
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit)
  .populate('userId', 'username firstName lastName avatar');
};

// Static method to find replies to a comment
commentSchema.statics.findReplies = function(commentId: string, page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;
  return this.find({ 
    parentCommentId: commentId,
    isDeleted: false 
  })
  .sort({ createdAt: 1 })
  .skip(skip)
  .limit(limit)
  .populate('userId', 'username firstName lastName avatar');
};

// Static method to get comment count for a post
commentSchema.statics.getCommentCount = function(postId: string) {
  return this.countDocuments({ 
    postId,
    isDeleted: false 
  });
};

export const Comment = model<IComment>('Comment', commentSchema);