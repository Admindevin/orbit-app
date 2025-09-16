import { IPost } from './post.model';
import { PostRepository, CreatePostData, UpdatePostData } from './post.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { createGCPStorageClient, GCS_FOLDERS } from '../../../../config/gcp-storage.config';
import { authRepository } from '../auth/auth.repository';

const postRepository = new PostRepository();
const pubsub = createPubSubClient();
const storage = createGCPStorageClient();

export interface PostResponse extends IPost {
  user?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
}

export class PostService {
  async createPost(userId: string, postData: CreatePostData): Promise<IPost> {
    // Verify user exists and is active
    const user = await authRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    const post = await postRepository.createPost({
      ...postData,
      userId
    });

    // Publish post created event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_CREATED',
        postId: post.id,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_CREATED',
        post_id: post.id,
        user_id: userId
      }
    });

    // Update user stats
    await authRepository.incrementStats(userId, 'postCount');

    return post;
  }

  async getPostById(postId: string): Promise<PostResponse> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    // Increment view count
    await postRepository.incrementStats(postId, 'views');

    // Get user info
    const user = await authRepository.findById(post.userId);
    
    return {
      ...post,
      user: user ? {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      } : undefined
    };
  }

  async updatePost(postId: string, userId: string, updateData: UpdatePostData): Promise<IPost> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    // Check ownership
    if (post.userId !== userId) {
      throw new Error('Not authorized to update this post');
    }

    const updatedPost = await postRepository.updatePost(postId, updateData);

    // Publish post updated event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_UPDATED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_UPDATED',
        post_id: postId,
        user_id: userId
      }
    });

    return updatedPost;
  }

  async deletePost(postId: string, userId: string): Promise<void> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    // Check ownership or admin role
    if (post.userId !== userId) {
      // Check if user is admin (you'd typically have role checking logic)
      const user = await authRepository.findById(userId);
      if (user?.role !== 'admin') {
        throw new Error('Not authorized to delete this post');
      }
    }

    await postRepository.deletePost(postId);

    // Publish post deleted event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_DELETED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_DELETED',
        post_id: postId,
        user_id: userId
      }
    });

    // Update user stats
    await authRepository.decrementStats(post.userId, 'postCount');
  }

  async getUserPosts(userId: string, page: number = 1, limit: number = 20): Promise<PostResponse[]> {
    const posts = await postRepository.findByUserId(userId, page, limit);
    
    // Get user info
    const user = await authRepository.findById(userId);
    if (!user) {
      return posts;
    }

    return posts.map(post => ({
      ...post,
      user: {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      }
    }));
  }

  async getFeedPosts(userId: string, page: number = 1, limit: number = 20): Promise<PostResponse[]> {
    const posts = await postRepository.getFeedPosts(userId, page, limit);
    
    // Get user info for each post
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await authRepository.findById(post.userId);
        return {
          ...post,
          user: user ? {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar
          } : undefined
        };
      })
    );

    return postsWithUsers;
  }

  async searchPosts(query: string, page: number = 1, limit: number = 20): Promise<PostResponse[]> {
    const posts = await postRepository.searchPosts(query, page, limit);
    
    // Get user info for each post
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await authRepository.findById(post.userId);
        return {
          ...post,
          user: user ? {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar
          } : undefined
        };
      })
    );

    return postsWithUsers;
  }

  async getPopularPosts(limit: number = 10): Promise<PostResponse[]> {
    const posts = await postRepository.findPopularPosts(limit);
    
    // Get user info for each post
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await authRepository.findById(post.userId);
        return {
          ...post,
          user: user ? {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar
          } : undefined
        };
      })
    );

    return postsWithUsers;
  }

  async getPostsByHashtag(hashtag: string, page: number = 1, limit: number = 20): Promise<PostResponse[]> {
    const posts = await postRepository.findByHashtag(hashtag, page, limit);
    
    // Get user info for each post
    const postsWithUsers = await Promise.all(
      posts.map(async (post) => {
        const user = await authRepository.findById(post.userId);
        return {
          ...post,
          user: user ? {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar
          } : undefined
        };
      })
    );

    return postsWithUsers;
  }

  async generateMediaUploadUrl(userId: string, fileType: string): Promise<string> {
    const bucket = storage.bucket(process.env.GCP_STORAGE_BUCKET || 'orbit-media-bucket');
    const fileName = `${GCS_FOLDERS.POST_MEDIA}/${userId}/${Date.now()}`;
    
    const [url] = await bucket.file(fileName).getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: fileType
    });

    return url;
  }

  async likePost(postId: string, userId: string): Promise<void> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    // Check if already liked (you'd typically have a likes table)
    // For now, we'll just increment the count
    await postRepository.incrementStats(postId, 'likes');

    // Publish like event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_LIKED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_LIKED',
        post_id: postId,
        user_id: userId
      }
    });
  }

  async unlikePost(postId: string, userId: string): Promise<void> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    await postRepository.decrementStats(postId, 'likes');

    // Publish unlike event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_UNLIKED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_UNLIKED',
        post_id: postId,
        user_id: userId
      }
    });
  }

  async sharePost(postId: string, userId: string): Promise<void> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    await postRepository.incrementStats(postId, 'shares');

    // Publish share event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_SHARED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_SHARED',
        post_id: postId,
        user_id: userId
      }
    });
  }

  async bookmarkPost(postId: string, userId: string): Promise<void> {
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    await postRepository.incrementStats(postId, 'bookmarks');

    // Publish bookmark event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_BOOKMARKED',
        postId: postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_BOOKMARKED',
        post_id: postId,
        user_id: userId
      }
    });
  }
}

export const postService = new PostService();