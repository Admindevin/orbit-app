import { Schema, model, Document, Types } from 'mongoose';

export interface ILike extends Document {
  userId: Types.ObjectId;
  postId?: Types.ObjectId;
  commentId?: Types.ObjectId;
  type: 'post' | 'comment';
  createdAt: Date;
}

const likeSchema = new Schema<ILike>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: 'Post',
    default: null,
    index: true
  },
  commentId: {
    type: Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
    index: true
  },
  type: {
    type: String,
    enum: ['post', 'comment'],
    required: true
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

// Compound indexes for unique likes
likeSchema.index({ userId: 1, postId: 1 }, { unique: true, partialFilterExpression: { postId: { $ne: null } } });
likeSchema.index({ userId: 1, commentId: 1 }, { unique: true, partialFilterExpression: { commentId: { $ne: null } } });

// Index for faster queries
likeSchema.index({ createdAt: -1 });
likeSchema.index({ type: 1, createdAt: -1 });

// Static method to check if user has liked a post/comment
likeSchema.statics.hasLiked = function(userId: string, targetId: string, type: 'post' | 'comment') {
  const query = type === 'post' 
    ? { userId, postId: targetId }
    : { userId, commentId: targetId };
  
  return this.findOne(query);
};

// Static method to get likes count for a post/comment
likeSchema.statics.getLikesCount = function(targetId: string, type: 'post' | 'comment') {
  const field = type === 'post' ? 'postId' : 'commentId';
  return this.countDocuments({ [field]: targetId });
};

// Static method to get users who liked a post/comment
likeSchema.statics.getLikers = function(targetId: string, type: 'post' | 'comment', page: number = 1, limit: number = 20) {
  const field = type === 'post' ? 'postId' : 'commentId';
  const skip = (page - 1) * limit;
  
  return this.find({ [field]: targetId })
    .populate('userId', 'username firstName lastName avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to get user's liked posts
likeSchema.statics.getUserLikedPosts = function(userId: string, page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;
  
  return this.find({ userId, type: 'post' })
    .populate('postId')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

export const Like = model<ILike>('Like', likeSchema);