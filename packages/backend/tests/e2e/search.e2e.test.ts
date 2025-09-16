import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { userRepository } from '../../modules/v1/users/user.repository';
import { postRepository } from '../../modules/v1/posts/post.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../utils/crypto.util');

describe('Search E2E Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Global Search', () => {
    const testUser = {
      id: 'search-user-123',
      email: 'search@example.com',
      firstName: 'Search',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'search-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should perform comprehensive search across all content types', async () => {
      const searchQuery = 'test query';
      
      // Mock search results from different modules
      const userResults = [
        {
          id: 'user-result-1',
          firstName: 'Test',
          lastName: 'User',
          username: 'testuser',
          profilePicture: 'https://example.com/avatar.jpg',
          isVerified: true
        }
      ];

      const postResults = [
        {
          id: 'post-result-1',
          content: 'This is a test post matching the search query',
          userId: 'user-1',
          likesCount: 15,
          commentsCount: 5,
          createdAt: new Date().toISOString()
        }
      ];

      const commentResults = [
        {
          id: 'comment-result-1',
          content: 'Test comment matching search',
          postId: 'post-1',
          userId: 'user-2',
          likesCount: 3,
          createdAt: new Date().toISOString()
        }
      ];

      // Mock individual repository search methods
      (userRepository.search as jest.Mock).mockResolvedValue({
        users: userResults,
        total: 1,
        page: 1,
        limit: 10
      });

      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: postResults,
        total: 1,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: searchQuery, page: 1, limit: 10 })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.users).toHaveLength(1);
      expect(searchResponse.body.data.posts).toHaveLength(1);
      expect(searchResponse.body.data.totalResults).toBe(2);
    });

    it('should handle empty search results', async () => {
      const searchQuery = 'nonexistentterm';

      (userRepository.search as jest.Mock).mockResolvedValue({
        users: [],
        total: 0,
        page: 1,
        limit: 10
      });

      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: searchQuery, page: 1, limit: 10 })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.users).toHaveLength(0);
      expect(searchResponse.body.data.posts).toHaveLength(0);
      expect(searchResponse.body.data.totalResults).toBe(0);
    });

    it('should support search filters and facets', async () => {
      const searchQuery = 'technology';
      const filters = {
        type: 'posts',
        tags: ['tech', 'programming'],
        minLikes: 10,
        dateRange: 'week'
      };

      const filteredResults = [
        {
          id: 'filtered-post-1',
          content: 'Technology post with filters',
          userId: 'tech-user-1',
          tags: ['tech', 'programming'],
          likesCount: 25,
          commentsCount: 8,
          createdAt: new Date().toISOString()
        }
      ];

      (postRepository.searchWithFilters as jest.Mock).mockResolvedValue({
        posts: filteredResults,
        total: 1,
        page: 1,
        limit: 10,
        facets: {
          tags: [
            { value: 'tech', count: 15 },
            { value: 'programming', count: 12 }
          ],
          dateRange: [
            { value: 'day', count: 5 },
            { value: 'week', count: 15 }
          ]
        }
      });

      const searchResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: searchQuery,
          ...filters,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.posts).toHaveLength(1);
      expect(searchResponse.body.data.facets).toBeDefined();
      expect(searchResponse.body.data.facets.tags).toHaveLength(2);
    });
  });

  describe('Advanced Search Features', () => {
    const testUser = {
      id: 'advanced-user-123',
      email: 'advanced@example.com',
      firstName: 'Advanced',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'advanced-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should support boolean search operators', async () => {
      const booleanQuery = 'technology AND (programming OR coding) NOT java';
      
      const booleanResults = [
        {
          id: 'bool-post-1',
          content: 'Technology and programming post',
          userId: 'user-1',
          tags: ['technology', 'programming'],
          likesCount: 20,
          commentsCount: 6
        }
      ];

      (postRepository.searchAdvanced as jest.Mock).mockResolvedValue({
        posts: booleanResults,
        total: 1,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/search/advanced')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: booleanQuery,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.posts).toHaveLength(1);
    });

    it('should support fuzzy search and typo tolerance', async () => {
      const typoQuery = 'technlogy'; // Intentional typo
      
      const fuzzyResults = [
        {
          id: 'fuzzy-post-1',
          content: 'Technology post with fuzzy matching',
          userId: 'user-1',
          tags: ['technology'],
          likesCount: 15,
          commentsCount: 4
        }
      ];

      (postRepository.searchFuzzy as jest.Mock).mockResolvedValue({
        posts: fuzzyResults,
        total: 1,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: typoQuery,
          fuzzy: true,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.posts).toHaveLength(1);
    });

    it('should support geographic search', async () => {
      const geoQuery = 'restaurants';
      const location = {
        latitude: 40.7128,
        longitude: -74.0060,
        radius: 10 // 10km radius
      };
      
      const geoResults = [
        {
          id: 'geo-post-1',
          content: 'Great restaurants in New York',
          userId: 'user-1',
          location: {
            type: 'Point',
            coordinates: [-74.0060, 40.7128]
          },
          likesCount: 30,
          commentsCount: 12
        }
      ];

      (postRepository.searchGeo as jest.Mock).mockResolvedValue({
        posts: geoResults,
        total: 1,
        page: 1,
        limit: 10
      });

      const searchResponse = await request(app)
        .get('/api/v1/search/geo')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: geoQuery,
          lat: location.latitude,
          lon: location.longitude,
          radius: location.radius,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(searchResponse.body.success).toBe(true);
      expect(searchResponse.body.data.posts).toHaveLength(1);
    });

    it('should support search autocomplete', async () => {
      const partialQuery = 'tech';
      
      const suggestions = [
        'technology',
        'tech news',
        'tech gadgets',
        'technical'
      ];

      (postRepository.autocomplete as jest.Mock).mockResolvedValue(suggestions);
      (userRepository.autocomplete as jest.Mock).mockResolvedValue(['techuser']);

      const autocompleteResponse = await request(app)
        .get('/api/v1/search/autocomplete')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ q: partialQuery })
        .expect(200);

      expect(autocompleteResponse.body.success).toBe(true);
      expect(autocompleteResponse.body.data.suggestions).toHaveLength(4);
      expect(autocompleteResponse.body.data.suggestions).toEqual(
        expect.arrayContaining(['technology', 'tech news'])
      );
    });
  });

  describe('Search Performance and Optimization', () => {
    const testUser = {
      id: 'perf-user-123',
      email: 'perf@example.com',
      firstName: 'Performance',
      lastName: 'User',
      isActive: true,
      isVerified: true
    };

    const authToken = 'perf-test-token';

    beforeEach(() => {
      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({
        userId: testUser.id,
        email: testUser.email
      });

      (userRepository.findById as jest.Mock).mockResolvedValue(testUser);
    });

    it('should handle high-volume search queries efficiently', async () => {
      const popularQuery = 'news';
      
      // Mock large result set with pagination
      const largeResults = Array.from({ length: 1000 }, (_, i) => ({
        id: `news-post-${i + 1}`,
        content: `News item ${i + 1} about current events`,
        userId: `user-${(i % 50) + 1}`,
        likesCount: Math.floor(Math.random() * 100) + 1,
        commentsCount: Math.floor(Math.random() * 20) + 1,
        createdAt: new Date(Date.now() - i * 3600000).toISOString()
      }));

      // Test first page
      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: largeResults.slice(0, 10),
        total: 1000,
        page: 1,
        limit: 10
      });

      const page1Response = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: popularQuery,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(page1Response.body.success).toBe(true);
      expect(page1Response.body.data.posts).toHaveLength(10);
      expect(page1Response.body.data.pagination.total).toBe(1000);
      expect(page1Response.body.data.pagination.pages).toBe(100);

      // Test response time (should be under 500ms for performance)
      expect(page1Response.body.metadata).toBeDefined();
      expect(page1Response.body.metadata.responseTime).toBeLessThan(500);
    });

    it('should use caching for frequent search queries', async () => {
      const frequentQuery = 'popular topic';
      
      // First request (uncached)
      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: [{ id: 'cached-post-1', content: 'Cached result' }],
        total: 1,
        page: 1,
        limit: 10
      });

      const firstResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: frequentQuery,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(firstResponse.body.success).toBe(true);
      expect(firstResponse.body.metadata.cache).toBe('miss');

      // Second request (should be cached)
      const secondResponse = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: frequentQuery,
          page: 1,
          limit: 10
        })
        .expect(200);

      expect(secondResponse.body.success).toBe(true);
      expect(secondResponse.body.metadata.cache).toBe('hit');
      expect(secondResponse.body.metadata.responseTime).toBeLessThan(
        firstResponse.body.metadata.responseTime
      );
    });

    it('should handle concurrent search requests', async () => {
      const concurrentQueries = [
        'technology',
        'science',
        'art',
        'music',
        'sports'
      ];

      const mockResults = concurrentQueries.map(query => ({
        posts: [{ id: `${query}-post-1`, content: `Result for ${query}` }],
        total: 1,
        page: 1,
        limit: 10
      }));

      const requests = concurrentQueries.map((query, index) => {
        (postRepository.search as jest.Mock).mockResolvedValueOnce(mockResults[index]);
        return request(app)
          .get('/api/v1/search')
          .set('Authorization', `Bearer ${authToken}`)
          .query({ q: query, page: 1, limit: 10 });
      });

      const responses = await Promise.all(requests);

      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      // Verify different results for different queries
      expect(responses[0].body.data.posts[0].id).toBe('technology-post-1');
      expect(responses[1].body.data.posts[0].id).toBe('science-post-1');
    });

    it('should monitor search performance metrics', async () => {
      const monitoredQuery = 'performance test';
      
      (postRepository.search as jest.Mock).mockResolvedValue({
        posts: [{ id: 'perf-post-1', content: 'Performance test result' }],
        total: 1,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get('/api/v1/search')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          q: monitoredQuery,
          page: 1,
          limit: 10,
          debug: true
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.metadata).toBeDefined();
      expect(response.body.metadata.queryTime).toBeDefined();
      expect(response.body.metadata.resultCount).toBe(1);
      expect(response.body.metadata.cacheStatus).toBeDefined();
    });
  });
});