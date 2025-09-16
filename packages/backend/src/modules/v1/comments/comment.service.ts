import { IComment } from './comment.model';
import { CommentRepository, CreateCommentData, UpdateCommentData } from './comment.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { postRepository } from '../posts/post.repository';
import { authRepository } from '../auth/auth.repository';

const commentRepository = new CommentRepository();
const pubsub = createPubSubClient();

export interface CommentResponse extends IComment {
  user?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  replies?: CommentResponse[];
}

export class CommentService {
  async createComment(userId: string, commentData: CreateCommentData): Promise<IComment> {
    // Verify user exists and is active
    const user = await authRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    // Verify post exists
    const post = await postRepository.findById(commentData.postId);
    if (!post) {
      throw new Error('Post not found');
    }

    // If this is a reply, verify parent comment exists
    if (commentData.parentCommentId) {
      const parentComment = await commentRepository.findById(commentData.parentCommentId);
      if (!parentComment) {
        throw new Error('Parent comment not found');
      }
    }

    const comment = await commentRepository.createComment({
      ...commentData,
      userId
    });

    // Publish comment created event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_CREATED',
        commentId: comment.id,
        postId: commentData.postId,
        userId: userId,
        parentCommentId: commentData.parentCommentId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_CREATED',
        post_id: commentData.postId,
        user_id: userId
      }
    });

    // Update post comment count
    await postRepository.incrementStats(commentData.postId, 'comments');

    return comment;
  }

  async getCommentById(commentId: string): Promise<CommentResponse> {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Get user info
    const user = await authRepository.findById(comment.userId);
    
    return {
      ...comment,
      user: user ? {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      } : undefined
    };
  }

  async getCommentsByPostId(postId: string, page: number = 1, limit: number = 50): Promise<CommentResponse[]> {
    const comments = await commentRepository.findByPostId(postId, page, limit);
    
    // Get user info for each comment and their replies
    const commentsWithUsers = await Promise.all(
      comments.map(async (comment) => {
        const user = await authRepository.findById(comment.userId);
        const replies = await this.getCommentReplies(comment.id, 1, 5);
        
        return {
          ...comment,
          user: user ? {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar
          } : undefined,
          replies
        };
      })
    );

    return commentsWithUsers;
  }

  async getCommentReplies(commentId: string, page: number = 1, limit: number = 20): Promise<CommentResponse[]> {
    const replies = await commentRepository.findReplies(commentId, page, limit);
    
    // Get user info for each reply
    const repliesWithUsers = await Promise.all(
      replies.map(async (reply) => {
        const user = await authRepository.findById(reply.userId);
        
        return {
          ...reply,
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

    return repliesWithUsers;
  }

  async updateComment(commentId: string, userId: string, updateData: UpdateCommentData): Promise<IComment> {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Check ownership
    if (comment.userId !== userId) {
      throw new Error('Not authorized to update this comment');
    }

    const updatedComment = await commentRepository.updateComment(commentId, updateData);

    // Publish comment updated event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_UPDATED',
        commentId: commentId,
        postId: comment.postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_UPDATED',
        post_id: comment.postId,
        user_id: userId
      }
    });

    return updatedComment;
  }

  async deleteComment(commentId: string, userId: string): Promise<void> {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Check ownership or admin role
    if (comment.userId !== userId) {
      // Check if user is admin
      const user = await authRepository.findById(userId);
      if (user?.role !== 'admin') {
        throw new Error('Not authorized to delete this comment');
      }
    }

    await commentRepository.deleteComment(commentId);

    // Publish comment deleted event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_DELETED',
        commentId: commentId,
        postId: comment.postId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_DELETED',
        post_id: comment.postId,
        user_id: userId
      }
    });

    // Update post comment count
    await postRepository.decrementStats(comment.postId, 'comments');
  }

  async likeComment(commentId: string, userId: string): Promise<void> {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // Check if already liked (you'd typically have a likes table)
    await commentRepository.incrementStats(commentId, 'likes');

    // Publish like event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_LIKED',
        commentId: commentId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_LIKED',
        comment_id: commentId,
        user_id: userId
      }
    });
  }

  async unlikeComment(commentId: string, userId: string): Promise<void> {
    const comment = await commentRepository.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    await commentRepository.decrementStats(commentId, 'likes');

    // Publish unlike event
    await pubsub.topic(PUBSUB_TOPICS.POST_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'COMMENT_UNLIKED',
        commentId: commentId,
        userId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'COMMENT_UNLIKED',
        comment_id: commentId,
        user_id: userId
      }
    });
  }

  async getUserComments(userId: string, page: number = 1, limit: number = 20): Promise<CommentResponse[]> {
    const comments = await commentRepository.getUserComments(userId, page, limit);
    
    // Get user info for each comment
    const commentsWithUsers = await Promise.all(
      comments.map(async (comment) => {
        const user = await authRepository.findById(comment.userId);
        
        return {
          ...comment,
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

    return commentsWithUsers;
  }

  async getCommentWithReplies(commentId: string): Promise<{ comment: CommentResponse; replies: CommentResponse[] }> {
    const result = await commentRepository.getCommentWithReplies(commentId);
    
    // Get user info for comment and replies
    const user = await authRepository.findById(result.comment.userId);
    const commentWithUser: CommentResponse = {
      ...result.comment,
      user: user ? {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatar: user.avatar
      } : undefined
    };

    const repliesWithUsers = await Promise.all(
      result.replies.map(async (reply) => {
        const replyUser = await authRepository.findById(reply.userId);
        
        return {
          ...reply,
          user: replyUser ? {
            id: replyUser.id,
            username: replyUser.username,
            firstName: replyUser.firstName,
            lastName: replyUser.lastName,
            avatar: replyUser.avatar
          } : undefined
        };
      })
    );

    return {
      comment: commentWithUser,
      replies: repliesWithUsers
    };
  }

  async getCommentCount(postId: string): Promise<number> {
    return commentRepository.getCommentCount(postId);
  }
}

export const commentService = new CommentService();