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

describe('Post E2E Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Post Creation and Management', () => {
    const testUser = {
      id: 'test-user-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'post-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should complete full post lifecycle', async () => {
      // Step 1: Create a post
      const postData = {
        content: 'This is a test post content for E2E testing',
        privacy: 'public',
        tags: ['test', 'e2e']
      };

      const mockPost = {
        id: 'test-post-123',
        ...postData,
        userId: testUser.id,
        save: jest.fn().mockResolvedValue(true)
      };

      (postRepository.create as jest.Mock).mockResolvedValue(mockPost);

      const createResponse = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(postData)
        .expect(201);

      expect(createResponse.body.success).toBe(true);
      expect(createResponse.body.data.content).toBe(postData.content);

      const postId = createResponse.body.data.id;

      // Step 2: Get the created post
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);
      (likeRepository.countByPostId as jest.Mock).mockResolvedValue(0);
      (commentRepository.countByPostId as jest.Mock).mockResolvedValue(0);

      const getResponse = await request(app)
        .get(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getResponse.body.success).toBe(true);
      expect(getResponse.body.data.id).toBe(postId);

      // Step 3: Like the post
      (likeRepository.create as jest.Mock).mockResolvedValue({
        id: 'like-123',
        userId: testUser.id,
        postId,
        type: 'post'
      });

      (postRepository.incrementLikes as jest.Mock).mockResolvedValue(true);

      const likeResponse = await request(app)
        .post(`/api/v1/posts/${postId}/like`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(likeResponse.body.success).toBe(true);

      // Step 4: Check like status
      (likeRepository.exists as jest.Mock).mockResolvedValue(true);
      (likeRepository.countByPostId as jest.Mock).mockResolvedValue(1);

      const likeStatusResponse = await request(app)
        .get(`/api/v1/posts/${postId}/like-status`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(likeStatusResponse.body.success).toBe(true);
      expect(likeStatusResponse.body.data.isLiked).toBe(true);
      expect(likeStatusResponse.body.data.likesCount).toBe(1);

      // Step 5: Add a comment
      const commentData = {
        content: 'This is a test comment on the post'
      };

      const mockComment = {
        id: 'comment-123',
        ...commentData,
        postId,
        userId: testUser.id,
        save: jest.fn().mockResolvedValue(true)
      };

      (commentRepository.create as jest.Mock).mockResolvedValue(mockComment);
      (postRepository.incrementComments as jest.Mock).mockResolvedValue(true);

      const commentResponse = await request(app)
        .post(`/api/v1/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(commentData)
        .expect(201);

      expect(commentResponse.body.success).toBe(true);
      expect(commentResponse.body.data.content).toBe(commentData.content);

      // Step 6: Get post comments
      (commentRepository.findByPostId as jest.Mock).mockResolvedValue({
        comments: [mockComment],
        total: 1,
        page: 1,
        limit: 10
      });

      const commentsResponse = await request(app)
        .get(`/api/v1/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(commentsResponse.body.success).toBe(true);
      expect(commentsResponse.body.data.comments).toHaveLength(1);

      // Step 7: Unlike the post
      (likeRepository.delete as jest.Mock).mockResolvedValue(true);
      (postRepository.decrementLikes as jest.Mock).mockResolvedValue(true);

      const unlikeResponse = await request(app)
        .delete(`/api/v1/posts/${postId}/like`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(unlikeResponse.body.success).toBe(true);

      // Step 8: Delete the post
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);
      (postRepository.delete as jest.Mock).mockResolvedValue(true);

      const deleteResponse = await request(app)
        .delete(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(deleteResponse.body.success).toBe(true);

      // Step 9: Verify post is deleted
      (postRepository.findById as jest.Mock).mockResolvedValue(null);

      const getDeletedResponse = await request(app)
        .get(`/api/v1/posts/${postId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(getDeletedResponse.body.success).toBe(false);
    });

    it('should handle post creation validation errors', async () => {
      const invalidPostData = {
        content: '', // Empty content
        privacy: 'invalid' // Invalid privacy setting
      };

      const response = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidPostData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation failed');
    });

    it('should handle unauthorized post operations', async () => {
      const otherUserPost = {
        id: 'other-post-123',
        content: 'Other user post',
        userId: 'other-user-123'
      };

      (postRepository.findById as jest.Mock).mockResolvedValue(otherUserPost);

      const response = await request(app)
        .delete(`/api/v1/posts/${otherUserPost.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('Post Feed and Discovery', () => {
    const testUser = {
      id: 'feed-user-123',
      email: 'feed@example.com',
      firstName: 'Feed',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'feed-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should browse and discover posts', async () => {
      // Step 1: Get main feed
      const feedPosts = [
        {
          id: 'feed-post-1',
          content: 'Feed post 1',
          userId: 'user-1',
          likesCount: 10,
          commentsCount: 5
        },
        {
          id: 'feed-post-2',
          content: 'Feed post 2',
          userId: 'user-2',
          likesCount: 20,
          commentsCount: 8
        }
      ];

      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: feedPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const feedResponse = await request(app)
        .get('/api/v1/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(feedResponse.body.success).toBe(true);
      expect(feedResponse.body.data.posts).toHaveLength(2);

      // Step 2: Get trending posts
      const trendingPosts = [
        {
          id: 'trending-post-1',
          content: 'Trending post 1',
          userId: 'user-3',
          likesCount: 100,
          commentsCount: 50,
          engagementScore: 95.5
        }
      ];

      (postRepository.findTrending as jest.Mock).mockResolvedValue({
        posts: trendingPosts,
        total: 1,
        page: 1,
        limit: 10
      });

      const trendingResponse = await request(app)
        .get('/api/v1/posts/trending')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(trendingResponse.body.success).toBe(true);
      expect(trendingResponse.body.data.posts).toHaveLength(1);

      // Step 3: Search posts
      const searchResults = [
        {
          id: 'search-post-1',
          content: 'Test search result',
          userId: 'user-4',
          likesCount: 15,
          commentsCount: 3
        }
      ];

      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: searchResults,
        total: 1,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/posts/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: 'test', page: 1, limit: 10 })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.posts).toHaveLength(1);

      // Step 4: Get posts by tag
      const tagPosts = [
        {
          id: 'tag-post-1',
          content: 'Tagged post',
          userId: 'user-5',
          tags: ['tech', 'programming'],
          likesCount: 25,
          commentsCount: 10
        }
      ];

      (postRepository.findByTag as jest.Mock).mockResolvedValue({
        posts: tagPosts,
        total: 1,
        page: 1,
        limit: 10
      });

      const tagResponse = await request(app)
        .get('/api/v1/posts/tags/tech')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(tagResponse.body.success).toBe(true);
      expect(tagResponse.body.data.posts).toHaveLength(1);
    });

    it('should handle empty feed scenarios', async () => {
      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.posts).toHaveLength(0);
    });
  });
});