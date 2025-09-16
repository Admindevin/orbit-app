import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { PostService } from './post.service';
import { PostRepository } from './post.repository';
import { authRepository } from '../auth/auth.repository';
import { IPost } from './post.model';

// Mock dependencies
jest.mock('./post.repository');
jest.mock('../auth/auth.repository');
jest.mock('../../../../config/pubsub.config');
jest.mock('../../../../config/gcp-storage.config');

const mockPostRepository = new PostRepository() as jest.Mocked<PostRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const postService = new PostService();

describe('PostService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createPost', () => {
    it('should create a post successfully', async () => {
      const userId = 'user123';
      const postData = {
        content: 'Test post content',
        privacy: 'public' as const
      };

      const mockUser = {
        id: userId,
        isActive: true
      } as any;

      const mockPost = {
        id: 'post123',
        userId,
        ...postData,
        stats: {
          likes: 0,
          comments: 0,
          shares: 0,
          views: 0,
          bookmarks: 0
        }
      } as IPost;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockPostRepository.createPost.mockResolvedValue(mockPost);

      const result = await postService.createPost(userId, postData);

      expect(result).toEqual(mockPost);
      expect(mockPostRepository.createPost).toHaveBeenCalledWith({
        ...postData,
        userId
      });
      expect(mockAuthRepository.incrementStats).toHaveBeenCalledWith(userId, 'postCount');
    });

    it('should throw error if user not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        postService.createPost('user123', { content: 'Test' })
      ).rejects.toThrow('User not found or inactive');
    });
  });

  describe('getPostById', () => {
    it('should get post by id successfully', async () => {
      const postId = 'post123';
      const mockPost = {
        id: postId,
        userId: 'user123',
        content: 'Test post',
        stats: { views: 0 }
      } as IPost;

      const mockUser = {
        id: 'user123',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User'
      } as any;

      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockAuthRepository.findById.mockResolvedValue(mockUser);

      const result = await postService.getPostById(postId);

      expect(result).toHaveProperty('user');
      expect(mockPostRepository.incrementStats).toHaveBeenCalledWith(postId, 'views');
    });

    it('should throw error if post not found', async () => {
      mockPostRepository.findById.mockResolvedValue(null);

      await expect(postService.getPostById('invalid-id')).rejects.toThrow('Post not found');
    });
  });

  describe('updatePost', () => {
    it('should update post successfully', async () => {
      const postId = 'post123';
      const userId = 'user123';
      const updateData = { content: 'Updated content' };

      const mockPost = {
        id: postId,
        userId,
        content: 'Original content'
      } as IPost;

      const updatedPost = {
        ...mockPost,
        ...updateData
      } as IPost;

      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockPostRepository.updatePost.mockResolvedValue(updatedPost);

      const result = await postService.updatePost(postId, userId, updateData);

      expect(result).toEqual(updatedPost);
      expect(mockPostRepository.updatePost).toHaveBeenCalledWith(postId, updateData);
    });

    it('should throw error if not authorized', async () => {
      const mockPost = {
        id: 'post123',
        userId: 'differentUser'
      } as IPost;

      mockPostRepository.findById.mockResolvedValue(mockPost);

      await expect(
        postService.updatePost('post123', 'user123', { content: 'Updated' })
      ).rejects.toThrow('Not authorized to update this post');
    });
  });

  describe('deletePost', () => {
    it('should delete post successfully', async () => {
      const postId = 'post123';
      const userId = 'user123';

      const mockPost = {
        id: postId,
        userId
      } as IPost;

      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockPostRepository.deletePost.mockResolvedValue();

      await postService.deletePost(postId, userId);

      expect(mockPostRepository.deletePost).toHaveBeenCalledWith(postId);
      expect(mockAuthRepository.decrementStats).toHaveBeenCalledWith(userId, 'postCount');
    });
  });

  describe('likePost', () => {
    it('should like post successfully', async () => {
      const postId = 'post123';
      const userId = 'user123';

      const mockPost = {
        id: postId,
        stats: { likes: 0 }
      } as IPost;

      mockPostRepository.findById.mockResolvedValue(mockPost);

      await postService.likePost(postId, userId);

      expect(mockPostRepository.incrementStats).toHaveBeenCalledWith(postId, 'likes');
    });
  });

  describe('getFeedPosts', () => {
    it('should get feed posts successfully', async () => {
      const userId = 'user123';
      const mockPosts = [
        { id: 'post1', userId: 'user1' },
        { id: 'post2', userId: 'user2' }
      ] as IPost[];

      const mockUsers = [
        { id: 'user1', username: 'user1' },
        { id: 'user2', username: 'user2' }
      ] as any[];

      mockPostRepository.getFeedPosts.mockResolvedValue(mockPosts);
      mockAuthRepository.findById.mockImplementation((id: string) => 
        Promise.resolve(mockUsers.find(user => user.id === id) || null)
      );

      const result = await postService.getFeedPosts(userId);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('user');
    });
  });

  describe('searchPosts', () => {
    it('should search posts successfully', async () => {
      const query = 'test';
      const mockPosts = [
        { id: 'post1', userId: 'user1', content: 'test post' }
      ] as IPost[];

      mockPostRepository.searchPosts.mockResolvedValue(mockPosts);
      mockAuthRepository.findById.mockResolvedValue({ id: 'user1', username: 'user1' } as any);

      const result = await postService.searchPosts(query);

      expect(result).toHaveLength(1);
      expect(result[0].content).toContain('test');
    });
  });
});