import { ILike } from './like.model';
import { LikeRepository, CreateLikeData } from './like.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { postRepository } from '../posts/post.repository';
import { commentRepository } from '../comments/comment.repository';
import { authRepository } from '../auth/auth.repository';

const likeRepository = new LikeRepository();
const pubsub = createPubSubClient();

export interface LikeResponse extends ILike {
  user?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
}

export class LikeService {
  async likePost(userId: string, postId: string): Promise<ILike> {
    // Verify user exists and is active
    const user = await authRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    // Verify post exists
    const post = await postRepository.findById(postId);
    if (!post) {
      throw new Error('Post not found');
    }

    const like = await likeRepository.createLike({
      userId,
      postId,
      type: 'post'
    });

    // Update post like count
    await postRepository.incrementStats(postId, 'likes');

    // Publish like event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'POST_LIKED',
        postId,
        userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'POST_LIKED',
        post_id: postId,
        user_id: userId
      }
    });

    return like;
  }

  async likeComment(userId: string, commentId: string): Promise<ILike> {
    // Verify user exists and is active
    const user = await authRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    // Verify comment exists
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    const like = await likeRepository.createLike({
      userId,
      commentId,
      type: 'comment'
    });

    // Update comment like count
    await commentRepository.incrementStats(commentId, 'likes');

    // Publish like event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_LIKED',
        commentId,
        userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_LIKED',
        comment_id: commentId,
        user_id: userId
      }
    });

    return like;
  }

  async unlikePost(userId: string, postId: string): Promise<boolean> {
    const deleted = await likeRepository.deleteLike(userId, postId, 'post');
    
    if (deleted) {
      // Update post like count
      await postRepository.decrementStats(postId, 'likes');

      // Publish unlike event
      await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'POST_UNLIKED',
          postId,
          userId,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'POST_UNLIKED',
          post_id: postId,
          user_id: userId
        }
      });
    }

    return deleted;
  }

  async unlikeComment(userId: string, commentId: string): Promise<boolean> {
    const deleted = await likeRepository.deleteLike(userId, commentId, 'comment');
    
    if (deleted) {
      // Update comment like count
      await commentRepository.decrementStats(commentId, 'likes');

      // Publish unlike event
      await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'COMMENT_UNLIKED',
          commentId,
          userId,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'COMMENT_UNLIKED',
          comment_id: commentId,
          user_id: userId
        }
      });
    }

    return deleted;
  }

  async hasLikedPost(userId: string, postId: string): Promise<boolean> {
    return likeRepository.hasLiked(userId, postId, 'post');
  }

  async hasLikedComment(userId: string, commentId: string): Promise<boolean> {
    return likeRepository.hasLiked(userId, commentId, 'comment');
  }

  async getPostLikesCount(postId: string): Promise<number> {
    return likeRepository.getLikesCount(postId, 'post');
  }

  async getCommentLikesCount(commentId: string): Promise<number> {
    return likeRepository.getLikesCount(commentId, 'comment');
  }

  async getPostLikers(postId: string, page: number = 1, limit: number = 20): Promise<LikeResponse[]> {
    const likers = await likeRepository.getLikers(postId, 'post', page, limit);
    
    return likers.map(liker => ({
      ...liker,
      user: liker.user_id ? {
        id: liker.user_id,
        username: liker.username,
        firstName: liker.first_name,
        lastName: liker.last_name,
        avatar: liker.avatar
      } : undefined
    }));
  }

  async getCommentLikers(commentId: string, page: number = 1, limit: number = 20): Promise<LikeResponse[]> {
    const likers = await likeRepository.getLikers(commentId, 'comment', page, limit);
    
    return likers.map(liker => ({
      ...liker,
      user: liker.user_id ? {
        id: liker.user_id,
        username: liker.username,
        firstName: liker.first_name,
        lastName: liker.last_name,
        avatar: liker.avatar
      } : undefined
    }));
  }

  async getUserLikedPosts(userId: string, page: number = 1, limit: number = 20): Promise<any[]> {
    return likeRepository.getUserLikedPosts(userId, page, limit);
  }

  async getUserLikedComments(userId: string, page: number = 1, limit: number = 20): Promise<any[]> {
    return likeRepository.getUserLikedComments(userId, page, limit);
  }

  async getRecentLikes(userId: string, limit: number = 10): Promise<any[]> {
    return likeRepository.getRecentLikes(userId, limit);
  }

  async bulkHasLikedPosts(userId: string, postIds: string[]): Promise<Record<string, boolean>> {
    return likeRepository.bulkHasLiked(userId, postIds, 'post');
  }

  async bulkHasLikedComments(userId: string, commentIds: string[]): Promise<Record<string, boolean>> {
    return likeRepository.bulkHasLiked(userId, commentIds, 'comment');
  }

  async togglePostLike(userId: string, postId: string): Promise<{ liked: boolean; like?: ILike }> {
    const hasLiked = await this.hasLikedPost(userId, postId);
    
    if (hasLiked) {
      await this.unlikePost(userId, postId);
      return { liked: false };
    } else {
      const like = await this.likePost(userId, postId);
      return { liked: true, like };
    }
  }

  async toggleCommentLike(userId: string, commentId: string): Promise<{ liked: boolean; like?: ILike }> {
    const hasLiked = await this.hasLikedComment(userId, commentId);
    
    if (hasLiked) {
      await this.unlikeComment(userId, commentId);
      return { liked: false };
    } else {
      const like = await this.likeComment(userId, commentId);
      return { liked: true, like };
    }
  }
}

export const likeService = new LikeService();