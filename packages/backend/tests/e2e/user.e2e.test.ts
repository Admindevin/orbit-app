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

describe('User E2E Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('User Profile Management', () => {
    const testUser = {
      id: 'test-user-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'user-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should complete full profile management flow', async () => {
      // Step 1: Get user profile
      (postRepository.countByUserId as jest.Mock).mockResolvedValue(5);
      (followerRepository.countFollowers as jest.Mock).mockResolvedValue(10);
      (followerRepository.countFollowing as jest.Mock).mockResolvedValue(3);

      const profileResponse = await request(app)
        .get(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.success).toBe(true);
      expect(profileResponse.body.data.user.id).toBe(testUser.id);
      expect(profileResponse.body.data.stats.postsCount).toBe(5);

      // Step 2: Update user profile
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        bio: 'Test bio',
        website: 'https://example.com'
      };

      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        ...updateData,
        save: jest.fn().mockResolvedValue(true)
      });

      const updateResponse = await request(app)
        .put(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(updateResponse.body.success).toBe(true);
      expect(updateResponse.body.data.firstName).toBe(updateData.firstName);
      expect(updateResponse.body.data.bio).toBe(updateData.bio);

      // Step 3: Search users
      const searchResults = [
        { id: 'user-1', firstName: 'Test', lastName: 'User1' },
        { id: 'user-2', firstName: 'Test', lastName: 'User2' }
      ];

      (userRepository.search as jest.Mock).mockResolvedValue({
        users: searchResults,
        total: 2,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/users/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: 'test', page: 1, limit: 10 })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.users).toHaveLength(2);

      // Step 4: Get user posts
      const userPosts = [
        { id: 'post-1', content: 'Post 1', userId: testUser.id },
        { id: 'post-2', content: 'Post 2', userId: testUser.id }
      ];

      (postRepository.findByUserId as jest.Mock).mockResolvedValue({
        posts: userPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const postsResponse = await request(app)
        .get(`/api/v1/users/${testUser.id}/posts`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(postsResponse.body.success).toBe(true);
      expect(postsResponse.body.data.posts).toHaveLength(2);

      // Step 5: Deactivate user account
      (userRepository.deactivate as jest.Mock).mockResolvedValue(true);

      const deactivateResponse = await request(app)
        .delete(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(deactivateResponse.body.success).toBe(true);

      // Step 6: Verify user is deactivated
      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        isActive: false
      });

      const deactivatedProfileResponse = await request(app)
        .get(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(deactivatedProfileResponse.body.success).toBe(true);
      expect(deactivatedProfileResponse.body.data.user.isActive).toBe(false);
    });

    it('should handle profile update validation errors', async () => {
      const invalidUpdateData = {
        website: 'invalid-url', // Invalid URL
        firstName: 'A'.repeat(101) // Too long
      };

      const updateResponse = await request(app)
        .put(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidUpdateData)
        .expect(400);

      expect(updateResponse.body.success).toBe(false);
      expect(updateResponse.body.error).toContain('Validation failed');
    });

    it('should handle unauthorized profile access', async () => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: 'different-user',
        email: 'different@example.com'
      });

      const response = await request(app)
        .put(`/api/v1/users/${testUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ firstName: 'Updated' })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('User Follow System', () => {
    const user1 = {
      id: 'user-1',
      email: 'user1@example.com',
      firstName: 'User',
      lastName: 'One',
      isActive: true
    };

    const user2 = {
      id: 'user-2',
      email: 'user2@example.com',
      firstName: 'User',
      lastName: 'Two',
      isActive: true
    };

    const authToken = 'follow-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: user1.id,
        email: user1.email
      });

      (userRepository.findById as jest.Mock).mockImplementation((id: string) => {
        if (id === user1.id) return Promise.resolve(user1);
        if (id === user2.id) return Promise.resolve(user2);
        return Promise.resolve(null);
      });
    });

    it('should complete follow/unfollow flow', async () => {
      // Step 1: Follow user
      (followerRepository.create as jest.Mock).mockResolvedValue({
        id: 'follow-1',
        followerId: user1.id,
        followingId: user2.id
      });

      const followResponse = await request(app)
        .post(`/api/v1/users/${user2.id}/follow`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(followResponse.body.success).toBe(true);

      // Step 2: Check follow status
      (followerRepository.exists as jest.Mock).mockResolvedValue(true);

      const checkFollowResponse = await request(app)
        .get(`/api/v1/users/${user2.id}/follow-status`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(checkFollowResponse.body.success).toBe(true);
      expect(checkFollowResponse.body.data.isFollowing).toBe(true);

      // Step 3: Get followers list
      const followersList = [{ id: 'user-1', firstName: 'User', lastName: 'One' }];

      (followerRepository.getFollowers as jest.Mock).mockResolvedValue({
        users: followersList,
        total: 1,
        page: 1,
        limit: 10
      });

      const followersResponse = await request(app)
        .get(`/api/v1/users/${user2.id}/followers`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(followersResponse.body.success).toBe(true);
      expect(followersResponse.body.data.users).toHaveLength(1);

      // Step 4: Unfollow user
      (followerRepository.delete as jest.Mock).mockResolvedValue(true);

      const unfollowResponse = await request(app)
        .delete(`/api/v1/users/${user2.id}/follow`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(unfollowResponse.body.success).toBe(true);

      // Step 5: Verify unfollow status
      (followerRepository.exists as jest.Mock).mockResolvedValue(false);

      const checkUnfollowResponse = await request(app)
        .get(`/api/v1/users/${user2.id}/follow-status`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(checkUnfollowResponse.body.success).toBe(true);
      expect(checkUnfollowResponse.body.data.isFollowing).toBe(false);
    });

    it('should prevent self-follow', async () => {
      const response = await request(app)
        .post(`/api/v1/users/${user1.id}/follow`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Cannot follow yourself');
    });

    it('should handle follow non-existent user', async () => {
      (userRepository.findById as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/v1/users/non-existent-user/follow')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('User not found');
    });
  });
});