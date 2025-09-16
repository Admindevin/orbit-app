import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { followerRepository } from '../../modules/v1/followers/follower.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/followers/follower.repository');
jest.mock('../../utils/crypto.util');

describe('Feed E2E Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Personalized Feed', () => {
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

    it('should display personalized feed based on user preferences', async () => {
      // Mock user's followed users
      const followedUsers = [
        { id: 'followed-user-1', firstName: 'Followed', lastName: 'User1' },
        { id: 'followed-user-2', firstName: 'Followed', lastName: 'User2' }
      ];

      (followerRepository.getFollowing as jest.Mock).mockResolvedValue({
        users: followedUsers,
        total: 2,
        page: 1,
        limit: 10
      });

      // Mock posts from followed users
      const followedPosts = [
        {
          id: 'followed-post-1',
          content: 'Post from followed user 1',
          userId: 'followed-user-1',
          likesCount: 15,
          commentsCount: 5,
          createdAt: new Date().toISOString()
        },
        {
          id: 'followed-post-2',
          content: 'Post from followed user 2',
          userId: 'followed-user-2',
          likesCount: 20,
          commentsCount: 8,
          createdAt: new Date(Date.now() - 86400000).toISOString() // 1 day ago
        }
      ];

      (postRepository.findByUserIds as jest.Mock).mockResolvedValue({
        posts: followedPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const feedResponse = await request(app)
        .get('/api/v1/feed/personalized')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(feedResponse.body.success).toBe(true);
      expect(feedResponse.body.data.posts).toHaveLength(2);
      expect(feedResponse.body.data.posts[0].userId).toBe('followed-user-1');
    });

    it('should handle empty personalized feed', async () => {
      // User follows no one
      (followerRepository.getFollowing as jest.Mock).mockResolvedValue({
        users: [],
        total: 0,
        page: 1,
        limit: 10
      });

      (postRepository.findByUserIds as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const feedResponse = await request(app)
        .get('/api/v1/feed/personalized')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(feedResponse.body.success).toBe(true);
      expect(feedResponse.body.data.posts).toHaveLength(0);
    });

    it('should apply content filtering based on user preferences', async () => {
      // Mock user preferences with content filters
      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        contentPreferences: {
          excludedTags: ['politics', 'nsfw'],
          preferredLanguages: ['en', 'es'],
          minEngagementScore: 10
        }
      });

      const filteredPosts = [
        {
          id: 'filtered-post-1',
          content: 'Filtered post that meets criteria',
          userId: 'user-1',
          tags: ['tech', 'programming'],
          language: 'en',
          engagementScore: 25,
          likesCount: 30,
          commentsCount: 12
        }
      ];

      (postRepository.findWithFilters as jest.Mock).mockResolvedValue({
        posts: filteredPosts,
        total: 1,
        page: 1,
        limit: 10
      });

      const filteredResponse = await request(app)
        .get('/api/v1/feed/filtered')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(filteredResponse.body.success).toBe(true);
      expect(filteredResponse.body.data.posts).toHaveLength(1);
      expect(filteredResponse.body.data.posts[0].tags).not.toContain('politics');
    });
  });

  describe('Feed Recommendations', () => {
    const testUser = {
      id: 'rec-user-123',
      email: 'rec@example.com',
      firstName: 'Rec',
      lastName: 'User',
      isActive: true,
      isVerified: true,
      interests: ['technology', 'science', 'programming']
    };

    const authToken = 'rec-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should provide content recommendations based on user interests', async () => {
      const recommendedPosts = [
        {
          id: 'rec-post-1',
          content: 'Recommended post about technology',
          userId: 'tech-user-1',
          tags: ['technology', 'innovation'],
          engagementScore: 95,
          likesCount: 150,
          commentsCount: 45
        },
        {
          id: 'rec-post-2',
          content: 'Recommended post about programming',
          userId: 'dev-user-1',
          tags: ['programming', 'javascript'],
          engagementScore: 88,
          likesCount: 120,
          commentsCount: 35
        }
      ];

      (postRepository.findRecommended as jest.Mock).mockResolvedValue({
        posts: recommendedPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const recommendationsResponse = await request(app)
        .get('/api/v1/feed/recommendations')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(recommendationsResponse.body.success).toBe(true);
      expect(recommendationsResponse.body.data.posts).toHaveLength(2);
      
      // Verify posts match user interests
      const postTags = recommendationsResponse.body.data.posts.flatMap((post: any) => post.tags);
      expect(postTags).toEqual(expect.arrayContaining(['technology', 'programming']));
    });

    it('should provide trending content recommendations', async () => {
      const trendingPosts = [
        {
          id: 'trending-post-1',
          content: 'Viral post trending worldwide',
          userId: 'popular-user-1',
          tags: ['viral', 'trending'],
          engagementScore: 99,
          likesCount: 1000,
          commentsCount: 300,
          sharesCount: 150
        },
        {
          id: 'trending-post-2',
          content: 'Another trending topic',
          userId: 'popular-user-2',
          tags: ['news', 'trending'],
          engagementScore: 92,
          likesCount: 800,
          commentsCount: 200,
          sharesCount: 100
        }
      ];

      (postRepository.findTrending as jest.Mock).mockResolvedValue({
        posts: trendingPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const trendingResponse = await request(app)
        .get('/api/v1/feed/trending')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(trendingResponse.body.success).toBe(true);
      expect(trendingResponse.body.data.posts).toHaveLength(2);
      
      // Verify posts have high engagement
      trendingResponse.body.data.posts.forEach((post: any) => {
        expect(post.engagementScore).toBeGreaterThan(90);
        expect(post.likesCount).toBeGreaterThan(500);
      });
    });

    it('should provide discovery recommendations for new users', async () => {
      // Simulate new user with no following or preferences
      (userRepository.findById as jest.Mock).mockResolvedValue({
        ...testUser,
        createdAt: new Date().toISOString(), // Very new user
        followersCount: 0,
        followingCount: 0
      });

      const discoveryPosts = [
        {
          id: 'discovery-post-1',
          content: 'Popular post for new users to discover',
          userId: 'established-user-1',
          tags: ['welcome', 'community'],
          engagementScore: 85,
          likesCount: 200,
          commentsCount: 50
        },
        {
          id: 'discovery-post-2',
          content: 'Another great post for discovery',
          userId: 'established-user-2',
          tags: ['introduction', 'features'],
          engagementScore: 78,
          likesCount: 150,
          commentsCount: 40
        }
      ];

      (postRepository.findForDiscovery as jest.Mock).mockResolvedValue({
        posts: discoveryPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const discoveryResponse = await request(app)
        .get('/api/v1/feed/discovery')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(discoveryResponse.body.success).toBe(true);
      expect(discoveryResponse.body.data.posts).toHaveLength(2);
      
      // Verify posts are good for discovery (not too niche, good engagement)
      discoveryResponse.body.data.posts.forEach((post: any) => {
        expect(post.engagementScore).toBeGreaterThan(75);
        expect(post.likesCount).toBeGreaterThan(100);
      });
    });
  });

  describe('Feed Engagement', () => {
    const testUser = {
      id: 'engage-user-123',
      email: 'engage@example.com',
      firstName: 'Engage',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'engage-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should track feed engagement and adjust recommendations', async () => {
      const feedPosts = [
        {
          id: 'engage-post-1',
          content: 'Post to engage with',
          userId: 'content-user-1',
          likesCount: 50,
          commentsCount: 15
        },
        {
          id: 'engage-post-2',
          content: 'Another engaging post',
          userId: 'content-user-2',
          likesCount: 30,
          commentsCount: 10
        }
      ];

      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: feedPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      // Get initial feed
      const initialFeedResponse = await request(app)
        .get('/api/v1/feed')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(initialFeedResponse.body.success).toBe(true);

      // Engage with a post (like it)
      const postId = initialFeedResponse.body.data.posts[0].id;
      
      (likeRepository.create as jest.Mock).mockResolvedValue({
        id: 'engage-like-1',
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

      // Get updated feed (should reflect engagement)
      const updatedFeedPosts = [
        {
          ...feedPosts[0],
          likesCount: 51, // Incremented
          userLiked: true
        },
        feedPosts[1]
      ];

      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: updatedFeedPosts,
        total: 2,
        page: 1,
        limit: 10
      });

      const updatedFeedResponse = await request(app)
        .get('/api/v1/feed')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(updatedFeedResponse.body.success).toBe(true);
      expect(updatedFeedResponse.body.data.posts[0].likesCount).toBe(51);
      expect(updatedFeedResponse.body.data.posts[0].userLiked).toBe(true);
    });

    it('should handle feed pagination correctly', async () => {
      // Generate mock posts for pagination test
      const allPosts = Array.from({ length: 25 }, (_, i) => ({
        id: `post-${i + 1}`,
        content: `Post content ${i + 1}`,
        userId: `user-${(i % 5) + 1}`,
        likesCount: Math.floor(Math.random() * 100) + 1,
        commentsCount: Math.floor(Math.random() * 20) + 1,
        createdAt: new Date(Date.now() - i * 3600000).toISOString() // Staggered times
      }));

      // Test page 1
      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: allPosts.slice(0, 10),
        total: 25,
        page: 1,
        limit: 10
      });

      const page1Response = await request(app)
        .get('/api/v1/feed')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(page1Response.body.success).toBe(true);
      expect(page1Response.body.data.posts).toHaveLength(10);
      expect(page1Response.body.data.pagination.page).toBe(1);
      expect(page1Response.body.data.pagination.total).toBe(25);
      expect(page1Response.body.data.pagination.pages).toBe(3);

      // Test page 2
      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: allPosts.slice(10, 20),
        total: 25,
        page: 2,
        limit: 10
      });

      const page2Response = await request(app)
        .get('/api/v1/feed')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 2, limit: 10 })
        .expect(200);

      expect(page2Response.body.success).toBe(true);
      expect(page2Response.body.data.posts).toHaveLength(10);
      expect(page2Response.body.data.pagination.page).toBe(2);

      // Test page 3 (last page with remaining items)
      (postRepository.findFeed as jest.Mock).mockResolvedValue({
        posts: allPosts.slice(20, 25),
        total: 25,
        page: 3,
        limit: 10
      });

      const page3Response = await request(app)
        .get('/api/v1/feed')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 3, limit: 10 })
        .expect(200);

      expect(page3Response.body.success).toBe(true);
      expect(page3Response.body.data.posts).toHaveLength(5);
      expect(page3Response.body.data.pagination.page).toBe(3);
    });
  });
});