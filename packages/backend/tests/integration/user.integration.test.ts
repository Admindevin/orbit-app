import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { userRepository } from '../../modules/v1/users/user.repository';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { followerRepository } from '../../modules/v1/followers/follower.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/followers/follower.repository');
jest.mock('../../utils/crypto.util');

describe('User Integration Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/users/:id', () => {
    it('should get user profile successfully', async () => {
      const userId = 'user-123';
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        isActive: true
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.countByUserId as jest.Mock).mockResolvedValue(10);
      (followerRepository.countFollowers as jest.Mock).mockResolvedValue(100);
      (followerRepository.countFollowing as jest.Mock).mockResolvedValue(50);

      const response = await request(app)
        .get(`/api/v1/users/${userId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.stats.postsCount).toBe(10);
    });

    it('should return 404 for non-existent user', async () => {
      const userId = 'non-existent-user';

      (userRepository.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/v1/users/${userId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });
  });

  describe('PUT /api/v1/users/:id', () => {
    it('should update user profile successfully', async () => {
      const userId = 'user-123';
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        bio: 'New bio'
      };

      const mockUser = {
        id: userId,
        email: 'test@example.com',
        ...updateData,
        save: jest.fn().mockResolvedValue(true)
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });

      const response = await request(app)
        .put(`/api/v1/users/${userId}`)
        .set('Authorization', 'Bearer valid_token')
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.firstName).toBe(updateData.firstName);
    });

    it('should return 403 for unauthorized update', async () => {
      const userId = 'user-123';
      const updateData = {
        firstName: 'Updated'
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId: 'different-user' });

      const response = await request(app)
        .put(`/api/v1/users/${userId}`)
        .set('Authorization', 'Bearer valid_token')
        .send(updateData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('GET /api/v1/users/:id/posts', () => {
    it('should get user posts successfully', async () => {
      const userId = 'user-123';
      const mockPosts = [
        { id: 'post-1', content: 'Post 1', userId },
        { id: 'post-2', content: 'Post 2', userId }
      ];

      (userRepository.findById as jest.Mock).mockResolvedValue({ id: userId });
      (postRepository.findByUserId as jest.Mock).mockResolvedValue({
        posts: mockPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get(`/api/v1/users/${userId}/posts`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(2);
      expect(response.body.data.pagination.total).toBe(2);
    });

    it('should return empty posts for user with no posts', async () => {
      const userId = 'user-123';

      (userRepository.findById as jest.Mock).mockResolvedValue({ id: userId });
      (postRepository.findByUserId as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get(`/api/v1/users/${userId}/posts`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(0);
    });
  });

  describe('GET /api/v1/users/search', () => {
    it('should search users successfully', async () => {
      const query = 'test';
      const mockUsers = [
        { id: 'user-1', firstName: 'Test', lastName: 'User' },
        { id: 'user-2', firstName: 'Test', lastName: 'User2' }
      ];

      (userRepository.search as jest.Mock).mockResolvedValue({
        users: mockUsers,
        total: 2,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/users/search')
        .query({ q: query, page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.users).toHaveLength(2);
    });

    it('should return error for missing query parameter', async () => {
      const response = await request(app)
        .get('/api/v1/users/search')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Query parameter is required');
    });
  });
});