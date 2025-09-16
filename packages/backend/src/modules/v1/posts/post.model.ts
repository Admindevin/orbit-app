import { Schema, model, Document, Types } from 'mongoose';

export interface IPost extends Document {
  userId: Types.ObjectId;
  content: string;
  media?: {
    type: 'image' | 'video' | 'gif';
    url: string;
    thumbnail?: string;
    duration?: number;
    width?: number;
    height?: number;
  }[];
  hashtags: string[];
  mentions: Types.ObjectId[];
  location?: {
    name: string;
    coordinates: [number, number]; // [longitude, latitude]
  };
  privacy: 'public' | 'private' | 'friends';
  isEdited: boolean;
  editedAt?: Date;
  stats: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
    bookmarks: number;
  };
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000,
    trim: true
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video', 'gif'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    thumbnail: {
      type: String,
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
  }],
  hashtags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  mentions: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  location: {
    name: {
      type: String,
      default: ''
    },
    coordinates: {
      type: [Number],
      index: '2dsphere',
      default: null
    }
  },
  privacy: {
    type: String,
    enum: ['public', 'private', 'friends'],
    default: 'public'
  },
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
    comments: {
      type: Number,
      default: 0,
      min: 0
    },
    shares: {
      type: Number,
      default: 0,
      min: 0
    },
    views: {
      type: Number,
      default: 0,
      min: 0
    },
    bookmarks: {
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
postSchema.index({ userId: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });
postSchema.index({ 'location.coordinates': '2dsphere' });
postSchema.index({ createdAt: -1 });
postSchema.index({ 'stats.likes': -1 });
postSchema.index({ 'stats.comments': -1 });

// Text search index
postSchema.index({
  content: 'text',
  hashtags: 'text'
});

// Virtual for popularity score
postSchema.virtual('popularityScore').get(function() {
  const { likes, comments, shares, views } = this.stats;
  return (likes * 2) + (comments * 3) + (shares * 4) + (views * 0.1);
});

// Pre-save middleware to extract hashtags and mentions
postSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // Extract hashtags
    const hashtagRegex = /#(\w+)/g;
    const hashtags = [];
    let match;
    
    while ((match = hashtagRegex.exec(this.content)) !== null) {
      hashtags.push(match[1].toLowerCase());
    }
    
    this.hashtags = [...new Set(hashtags)]; // Remove duplicates

    // Extract mentions (assuming @username format)
    const mentionRegex = /@(\w+)/g;
    // This would typically be resolved to user IDs in the service layer
  }
  next();
});

// Static method to find popular posts
postSchema.statics.findPopularPosts = function(limit: number = 10) {
  return this.find({ isDeleted: false })
    .sort({ 'stats.likes': -1, 'stats.comments': -1, createdAt: -1 })
    .limit(limit)
    .populate('userId', 'username firstName lastName avatar');
};

// Static method to find posts by hashtag
postSchema.statics.findByHashtag = function(hashtag: string, page: number = 1, limit: number = 20) {
  const skip = (page - 1) * limit;
  return this.find({ 
    hashtags: hashtag.toLowerCase(),
    isDeleted: false 
  })
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit)
  .populate('userId', 'username firstName lastName avatar');
};

export const Post = model<IPost>('Post', postSchema);