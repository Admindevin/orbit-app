import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { likeRepository } from '../../modules/v1/likes/like.repository';
import { commentRepository } from '../../modules/v1/comments/comment.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/likes/like.repository');
jest.mock('../../modules/v1/comments/comment.repository');
jest.mock('../../utils/crypto.util');

describe('Post Integration Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/posts', () => {
    it('should create post successfully', async () => {
      const userId = 'user-123';
      const postData = {
        content: 'Test post content',
        privacy: 'public'
      };

      const mockUser = { id: userId, isActive: true };
      const mockPost = { id: 'post-123', ...postData, userId };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.create as jest.Mock).mockResolvedValue(mockPost);

      const response = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', 'Bearer valid_token')
        .send(postData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBe(postData.content);
    });

    it('should return error for invalid post data', async () => {
      const userId = 'user-123';
      const postData = {
        content: '', // Empty content
        privacy: 'public'
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });

      const response = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', 'Bearer valid_token')
        .send(postData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation failed');
    });
  });

  describe('GET /api/v1/posts/:id', () => {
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

      const response = await request(app)
        .get(`/api/v1/posts/${postId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBe(mockPost.content);
      expect(response.body.data.stats.likesCount).toBe(10);
    });

    it('should return 404 for non-existent post', async () => {
      const postId = 'non-existent-post';

      (postRepository.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/v1/posts/${postId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('GET /api/v1/posts', () => {
    it('should get posts feed successfully', async () => {
      const mockPosts = [
        { id: 'post-1', content: 'Post 1', userId: 'user-123' },
        { id: 'post-2', content: 'Post 2', userId: 'user-123' }
      ];

      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: mockPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/posts')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(2);
    });

    it('should handle empty feed', async () => {
      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/posts')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(0);
    });
  });

  describe('DELETE /api/v1/posts/:id', () => {
    it('should delete post successfully', async () => {
      const userId = 'user-123';
      const postId = 'post-123';

      const mockPost = {
        id: postId,
        userId,
        delete: jest.fn().mockResolvedValue(true)
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);

      const response = await request(app)
        .delete(`/api/v1/posts/${postId}`)
        .set('Authorization', 'Bearer valid_token')
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should return 403 for unauthorized deletion', async () => {
      const userId = 'user-123';
      const postId = 'post-123';

      const mockPost = {
        id: postId,
        userId: 'different-user'
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);

      const response = await request(app)
        .delete(`/api/v1/posts/${postId}`)
        .set('Authorization', 'Bearer valid_token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Unauthorized');
    });
  });
});