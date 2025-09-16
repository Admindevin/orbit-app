import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { LikeService } from './like.service';
import { LikeRepository } from './like.repository';
import { postRepository } from '../posts/post.repository';
import { commentRepository } from '../comments/comment.repository';
import { authRepository } from '../auth/auth.repository';
import { ILike } from './like.model';

// Mock dependencies
jest.mock('./like.repository');
jest.mock('../posts/post.repository');
jest.mock('../comments/comment.repository');
jest.mock('../auth/auth.repository');
jest.mock('../../../../config/pubsub.config');

const mockLikeRepository = new LikeRepository() as jest.Mocked<LikeRepository>;
const mockPostRepository = postRepository as jest.Mocked<typeof postRepository>;
const mockCommentRepository = commentRepository as jest.Mocked<typeof commentRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const likeService = new LikeService();

describe('LikeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('likePost', () => {
    it('should like a post successfully', async () => {
      const userId = 'user123';
      const postId = 'post123';

      const mockUser = { id: userId, isActive: true } as any;
      const mockPost = { id: postId } as any;
      const mockLike = { id: 'like123', userId, postId, type: 'post' } as ILike;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockLikeRepository.createLike.mockResolvedValue(mockLike);

      const result = await likeService.likePost(userId, postId);

      expect(result).toEqual(mockLike);
      expect(mockLikeRepository.createLike).toHaveBeenCalledWith({
        userId,
        postId,
        type: 'post'
      });
      expect(mockPostRepository.incrementStats).toHaveBeenCalledWith(postId, 'likes');
    });

    it('should throw error if user not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        likeService.likePost('user123', 'post123')
      ).rejects.toThrow('User not found or inactive');
    });

    it('should throw error if post not found', async () => {
      mockAuthRepository.findById.mockResolvedValue({} as any);
      mockPostRepository.findById.mockResolvedValue(null);

      await expect(
        likeService.likePost('user123', 'post123')
      ).rejects.toThrow('Post not found');
    });
  });

  describe('unlikePost', () => {
    it('should unlike a post successfully', async () => {
      const userId = 'user123';
      const postId = 'post123';

      mockLikeRepository.deleteLike.mockResolvedValue(true);

      const result = await likeService.unlikePost(userId, postId);

      expect(result).toBe(true);
      expect(mockPostRepository.decrementStats).toHaveBeenCalledWith(postId, 'likes');
    });

    it('should return false if like not found', async () => {
      mockLikeRepository.deleteLike.mockResolvedValue(false);

      const result = await likeService.unlikePost('user123', 'post123');

      expect(result).toBe(false);
      expect(mockPostRepository.decrementStats).not.toHaveBeenCalled();
    });
  });

  describe('hasLikedPost', () => {
    it('should return true if user liked post', async () => {
      mockLikeRepository.hasLiked.mockResolvedValue(true);

      const result = await likeService.hasLikedPost('user123', 'post123');

      expect(result).toBe(true);
    });

    it('should return false if user not liked post', async () => {
      mockLikeRepository.hasLiked.mockResolvedValue(false);

      const result = await likeService.hasLikedPost('user123', 'post123');

      expect(result).toBe(false);
    });
  });

  describe('getPostLikesCount', () => {
    it('should return likes count for post', async () => {
      mockLikeRepository.getLikesCount.mockResolvedValue(5);

      const result = await likeService.getPostLikesCount('post123');

      expect(result).toBe(5);
    });
  });

  describe('togglePostLike', () => {
    it('should like post if not liked', async () => {
      const userId = 'user123';
      const postId = 'post123';
      const mockLike = { id: 'like123' } as ILike;

      mockLikeRepository.hasLiked.mockResolvedValue(false);
      mockLikeRepository.createLike.mockResolvedValue(mockLike);

      const result = await likeService.togglePostLike(userId, postId);

      expect(result.liked).toBe(true);
      expect(result.like).toEqual(mockLike);
    });

    it('should unlike post if already liked', async () => {
      const userId = 'user123';
      const postId = 'post123';

      mockLikeRepository.hasLiked.mockResolvedValue(true);
      mockLikeRepository.deleteLike.mockResolvedValue(true);

      const result = await likeService.togglePostLike(userId, postId);

      expect(result.liked).toBe(false);
      expect(result.like).toBeUndefined();
    });
  });

  describe('bulkHasLikedPosts', () => {
    it('should return like status for multiple posts', async () => {
      const userId = 'user123';
      const postIds = ['post1', 'post2', 'post3'];
      const expectedResult = { post1: true, post2: false, post3: true };

      mockLikeRepository.bulkHasLiked.mockResolvedValue(expectedResult);

      const result = await likeService.bulkHasLikedPosts(userId, postIds);

      expect(result).toEqual(expectedResult);
    });
  });

  describe('getPostLikers', () => {
    it('should return post likers with user info', async () => {
      const postId = 'post123';
      const mockLikers = [
        { user_id: 'user1', username: 'user1' },
        { user_id: 'user2', username: 'user2' }
      ];

      mockLikeRepository.getLikers.mockResolvedValue(mockLikers);

      const result = await likeService.getPostLikers(postId);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('user');
    });
  });

  describe('getRecentLikes', () => {
    it('should return recent likes for user content', async () => {
      const userId = 'user123';
      const mockLikes = [
        { type: 'post', content: 'Test post' },
        { type: 'comment', content: 'Test comment' }
      ];

      mockLikeRepository.getRecentLikes.mockResolvedValue(mockLikes);

      const result = await likeService.getRecentLikes(userId);

      expect(result).toHaveLength(2);
    });
  });
});