import { PostService } from '../../modules/v1/posts/post.service';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { likeRepository } from '../../modules/v1/likes/like.repository';
import { commentRepository } from '../../modules/v1/comments/comment.repository';
import { logger } from '../../logger/logger';
import { eventProducer } from '../../queues/event.producer';

jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/likes/like.repository');
jest.mock('../../modules/v1/comments/comment.repository');
jest.mock('../../logger/logger');
jest.mock('../../queues/event.producer');

describe('PostService', () => {
  let postService: PostService;

  beforeEach(() => {
    postService = new PostService();
    jest.clearAllMocks();
  });

  describe('createPost', () => {
    it('should create post successfully', async () => {
      const userId = 'user-123';
      const postData = {
        content: 'Test post content',
        privacy: 'public'
      };

      const mockUser = {
        id: userId,
        isActive: true
      };

      const mockPost = {
        id: 'post-123',
        ...postData,
        userId,
        save: jest.fn().mockResolvedValue(true)
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.create as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.createPost(userId, postData);

      expect(result.success).toBe(true);
      expect(result.data.content).toBe(postData.content);
      expect(eventProducer.produceContentEvent).toHaveBeenCalled();
    });

    it('should validate post content', async () => {
      const userId = 'user-123';
      const postData = {
        content: '', // Empty content
        privacy: 'public'
      };

      const result = await postService.createPost(userId, postData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Validation failed');
    });

    it('should return error for inactive user', async () => {
      const userId = 'user-123';
      const postData = {
        content: 'Test post',
        privacy: 'public'
      };

      (userRepository.findById as jest.Mock).mockResolvedValue({
        id: userId,
        isActive: false
      });

      const result = await postService.createPost(userId, postData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User is inactive');
    });
  });

  describe('getPost', () => {
    it('should get post successfully', async () => {
      const postId = 'post-123';
      const mockPost = {
        id: postId,
        content: 'Test post',
        userId: 'user-123',
        isPublished: true
      };

      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);
      (likeRepository.countByPostId as jest.Mock).mockResolvedValue(10);
      (commentRepository.countByPostId as jest.Mock).mockResolvedValue(5);

      const result = await postService.getPost(postId);

      expect(result.success).toBe(true);
      expect(result.data.content).toBe(mockPost.content);
      expect(result.data.stats.likesCount).toBe(10);
    });

    it('should return error for non-existent post', async () => {
      const postId = 'non-existent-post';

      (postRepository.findById as jest.Mock).mockResolvedValue(null);

      const result = await postService.getPost(postId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });

    it('should return error for unpublished post', async () => {
      const postId = 'post-123';
      const mockPost = {
        id: postId,
        content: 'Test post',
        userId: 'user-123',
        isPublished: false
      };

      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.getPost(postId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });
  });

  describe('getUserPosts', () => {
    it('should get user posts successfully', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 10;

      const mockPosts = [
        { id: 'post-1', content: 'Post 1', userId },
        { id: 'post-2', content: 'Post 2', userId }
      ];

      (postRepository.findByUserId as jest.Mock).mockResolvedValue({
        posts: mockPosts,
        total: 2,
        page,
        limit
      });

      const result = await postService.getUserPosts(userId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.posts).toHaveLength(2);
      expect(result.data.pagination.total).toBe(2);
    });

    it('should handle empty posts', async () => {
      const userId = 'user-123';
      const page = 1;
      const limit = 10;

      (postRepository.findByUserId as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page,
        limit
      });

      const result = await postService.getUserPosts(userId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.posts).toHaveLength(0);
    });
  });

  describe('deletePost', () => {
    it('should delete post successfully', async () => {
      const userId = 'user-123';
      const postId = 'post-123';

      const mockPost = {
        id: postId,
        userId,
        delete: jest.fn().mockResolvedValue(true)
      };

      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.deletePost(userId, postId);

      expect(result.success).toBe(true);
      expect(mockPost.delete).toHaveBeenCalled();
    });

    it('should return error for unauthorized deletion', async () => {
      const userId = 'user-123';
      const postId = 'post-123';

      const mockPost = {
        id: postId,
        userId: 'different-user'
      };

      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.deletePost(userId, postId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized');
    });
  });
});