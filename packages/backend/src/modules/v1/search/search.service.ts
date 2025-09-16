import { createElasticsearchClient, ELASTICSEARCH_INDICES } from '../../../../config/elasticsearch.config';
import { postRepository } from '../posts/post.repository';
import { authRepository } from '../auth/auth.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';

const esClient = createElasticsearchClient();
const pubsub = createPubSubClient();

export interface SearchResult {
  type: 'post' | 'user' | 'hashtag';
  id: string;
  score: number;
  data: any;
}

export interface SearchOptions {
  filters?: {
    type?: ('post' | 'user' | 'hashtag')[];
    userId?: string;
    hashtag?: string;
    location?: string;
    dateRange?: {
      from?: Date;
      to?: Date;
    };
    minLikes?: number;
    minComments?: number;
  };
  sort?: {
    field: string;
    order: 'asc' | 'desc';
  };
  boost?: {
    fields: { [field: string]: number };
  };
}

export interface AutocompleteResult {
  type: 'user' | 'hashtag' | 'suggestion';
  text: string;
  score: number;
  count?: number;
}

export interface SearchAnalytics {
  query: string;
  resultsCount: number;
  responseTime: number;
  filters?: any;
  userId?: string;
  timestamp: Date;
}

export class SearchService {
  async search(
    query: string,
    page: number = 1,
    limit: number = 20,
    options: SearchOptions = {}
  ): Promise<{ results: SearchResult[]; total: number; aggregations?: any }> {
    const startTime = Date.now();
    
    try {
      const searchBody = this.buildSearchBody(query, options, page, limit);
      const { body } = await esClient.search({
        index: Object.values(ELASTICSEARCH_INDICES).join(','),
        body: searchBody
      });

      const results = await this.processSearchResults(body);
      const total = body.hits.total.value || 0;
      const aggregations = body.aggregations;

      const responseTime = Date.now() - startTime;

      // Log search analytics
      await this.logSearchAnalytics({
        query,
        resultsCount: total,
        responseTime,
        filters: options.filters,
        timestamp: new Date()
      });

      return { results, total, aggregations };
    } catch (error) {
      console.error('Elasticsearch search failed:', error);
      // Fallback to database search
      return this.fallbackSearch(query, page, limit, options);
    }
  }

  async autocomplete(
    query: string,
    limit: number = 10,
    types: ('user' | 'hashtag')[] = ['user', 'hashtag']
  ): Promise<AutocompleteResult[]> {
    try {
      const body = {
        query: {
          bool: {
            should: []
          }
        },
        size: 0,
        aggs: {
          users: {
            terms: {
              field: "username.keyword",
              include: `${query}.*`,
              size: limit
            }
          },
          hashtags: {
            terms: {
              field: "hashtags.keyword",
              include: `${query}.*`,
              size: limit
            }
          }
        }
      };

      const { body: result } = await esClient.search({
        index: types.includes('user') ? ELASTICSEARCH_INDICES.USERS : ELASTICSEARCH_INDICES.POSTS,
        body
      });

      const results: AutocompleteResult[] = [];

      // Process user suggestions
      if (result.aggregations?.users?.buckets) {
        result.aggregations.users.buckets.forEach((bucket: any) => {
          results.push({
            type: 'user',
            text: bucket.key,
            score: bucket.doc_count,
            count: bucket.doc_count
          });
        });
      }

      // Process hashtag suggestions
      if (result.aggregations?.hashtags?.buckets) {
        result.aggregations.hashtags.buckets.forEach((bucket: any) => {
          results.push({
            type: 'hashtag',
            text: `#${bucket.key}`,
            score: bucket.doc_count,
            count: bucket.doc_count
          });
        });
      }

      // Add query suggestions
      if (results.length < limit) {
        results.push({
          type: 'suggestion',
          text: query,
          score: 1
        });
      }

      return results.sort((a, b) => b.score - a.score).slice(0, limit);
    } catch (error) {
      console.error('Autocomplete search failed:', error);
      return this.fallbackAutocomplete(query, limit, types);
    }
  }

  async searchPosts(
    query: string,
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<{ posts: any[]; total: number }> {
    const searchBody = {
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query: query,
                fields: ['content', 'hashtags'],
                fuzziness: 'AUTO'
              }
            }
          ]
        }
      },
      sort: [
        { _score: { order: 'desc' } },
        { createdAt: { order: 'desc' } }
      ],
      from: (page - 1) * limit,
      size: limit
    };

    // Add filters
    if (filters) {
      if (filters.userId) {
        searchBody.query.bool.filter = [
          { term: { userId: filters.userId } }
        ];
      }
      if (filters.hashtag) {
        searchBody.query.bool.must.push({
          term: { hashtags: filters.hashtag.toLowerCase() }
        });
      }
      if (filters.minLikes) {
        searchBody.query.bool.filter.push({
          range: { 'stats.likes': { gte: filters.minLikes } }
        });
      }
      if (filters.dateRange) {
        searchBody.query.bool.filter.push({
          range: {
            createdAt: {
              gte: filters.dateRange.from?.toISOString(),
              lte: filters.dateRange.to?.toISOString()
            }
          }
        });
      }
    }

    try {
      const { body } = await esClient.search({
        index: ELASTICSEARCH_INDICES.POSTS,
        body: searchBody
      });

      const postIds = body.hits.hits.map((hit: any) => hit._id);
      const posts = await postRepository.findPostsByIds(postIds);

      return {
        posts: posts.map(post => ({
          ...post,
          score: body.hits.hits.find((h: any) => h._id === post.id)?._score || 0
        })),
        total: body.hits.total.value
      };
    } catch (error) {
      console.error('Post search failed:', error);
      return this.fallbackPostSearch(query, page, limit, filters);
    }
  }

  async searchUsers(
    query: string,
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<{ users: any[]; total: number }> {
    const searchBody = {
      query: {
        bool: {
          should: [
            {
              multi_match: {
                query: query,
                fields: ['username', 'firstName', 'lastName', 'bio'],
                fuzziness: 'AUTO'
              }
            }
          ]
        }
      },
      sort: [
        { _score: { order: 'desc' } },
        { createdAt: { order: 'desc' } }
      ],
      from: (page - 1) * limit,
      size: limit
    };

    // Add filters
    if (filters?.minFollowers) {
      searchBody.query.bool.filter = [
        { range: { 'stats.followerCount': { gte: filters.minFollowers } } }
      ];
    }

    try {
      const { body } = await esClient.search({
        index: ELASTICSEARCH_INDICES.USERS,
        body: searchBody
      });

      const userIds = body.hits.hits.map((hit: any) => hit._id);
      const users = await authRepository.findUsersByIds(userIds);

      return {
        users: users.map(user => ({
          ...user,
          score: body.hits.hits.find((h: any) => h._id === user.id)?._score || 0
        })),
        total: body.hits.total.value
      };
    } catch (error) {
      console.error('User search failed:', error);
      return this.fallbackUserSearch(query, page, limit, filters);
    }
  }

  async searchHashtags(
    query: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ hashtags: any[]; total: number }> {
    try {
      const { body } = await esClient.search({
        index: ELASTICSEARCH_INDICES.POSTS,
        body: {
          query: {
            term: {
              'hashtags.keyword': query.toLowerCase()
            }
          },
          aggs: {
            hashtag_stats: {
              terms: {
                field: 'hashtags.keyword',
                size: limit
              },
              aggs: {
                post_count: {
                  value_count: {
                    field: 'id'
                  }
                },
                avg_likes: {
                  avg: {
                    field: 'stats.likes'
                  }
                }
              }
            }
          },
          size: 0
        }
      });

      const hashtags = body.aggregations?.hashtag_stats?.buckets?.map((bucket: any) => ({
        name: bucket.key,
        postCount: bucket.post_count.value,
        avgLikes: bucket.avg_likes.value,
        score: bucket.doc_count
      })) || [];

      return {
        hashtags: hashtags.slice((page - 1) * limit, page * limit),
        total: hashtags.length
      };
    } catch (error) {
      console.error('Hashtag search failed:', error);
      return this.fallbackHashtagSearch(query, page, limit);
    }
  }

  async getSearchSuggestions(
    query: string,
    limit: number = 5
  ): Promise<string[]> {
    try {
      const { body } = await esClient.search({
        index: ELASTICSEARCH_INDICES.POSTS,
        body: {
          suggest: {
            text: query,
            content_suggest: {
              term: {
                field: 'content',
                suggest_mode: 'popular'
              }
            },
            hashtag_suggest: {
              term: {
                field: 'hashtags',
                suggest_mode: 'popular'
              }
            }
          },
          size: 0
        }
      });

      const suggestions = new Set<string>();

      // Add original query
      suggestions.add(query);

      // Add content suggestions
      body.suggest?.content_suggest?.[0]?.options?.forEach((option: any) => {
        suggestions.add(option.text);
      });

      // Add hashtag suggestions
      body.suggest?.hashtag_suggest?.[0]?.options?.forEach((option: any) => {
        suggestions.add(`#${option.text}`);
      });

      return Array.from(suggestions).slice(0, limit);
    } catch (error) {
      console.error('Search suggestions failed:', error);
      return [query];
    }
  }

  async getTrendingSearches(limit: number = 10): Promise<string[]> {
    try {
      // In a real implementation, this would query search analytics
      // For now, return some mock trending searches
      return [
        'technology',
        'programming',
        'web development',
        'machine learning',
        'artificial intelligence',
        'blockchain',
        'cloud computing',
        'cybersecurity',
        'data science',
        'iot'
      ].slice(0, limit);
    } catch (error) {
      console.error('Trending searches failed:', error);
      return [];
    }
  }

  async getSearchHistory(userId: string, limit: number = 20): Promise<string[]> {
    try {
      // In a real implementation, this would query search history from database
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Search history failed:', error);
      return [];
    }
  }

  async clearSearchHistory(userId: string): Promise<void> {
    try {
      // In a real implementation, this would clear search history from database
      console.log(`Cleared search history for user: ${userId}`);
    } catch (error) {
      console.error('Clear search history failed:', error);
      throw error;
    }
  }

  private buildSearchBody(query: string, options: SearchOptions, page: number, limit: number): any {
    const body: any = {
      query: {
        bool: {
          should: []
        }
      },
      from: (page - 1) * limit,
      size: limit,
      sort: [
        { _score: { order: 'desc' } },
        { createdAt: { order: 'desc' } }
      ]
    };

    // Add query to search across multiple indices
    if (query.trim()) {
      body.query.bool.should.push(
        {
          multi_match: {
            query: query,
            fields: ['content', 'hashtags^2'],
            fuzziness: 'AUTO',
            boost: 2
          }
        },
        {
          multi_match: {
            query: query,
            fields: ['username^3', 'firstName^2', 'lastName^2', 'bio'],
            fuzziness: 'AUTO',
            boost: 3
          }
        }
      );
    } else {
      // If no query, match all but still apply filters
      body.query.bool.must = { match_all: {} };
    }

    // Add filters
    if (options.filters) {
      body.query.bool.filter = body.query.bool.filter || [];

      if (options.filters.type) {
        body.query.bool.filter.push({
          terms: { _index: options.filters.type.map(t => ELASTICSEARCH_INDICES[t.toUpperCase()]) }
        });
      }

      if (options.filters.userId) {
        body.query.bool.filter.push({ term: { userId: options.filters.userId } });
      }

      if (options.filters.hashtag) {
        body.query.bool.filter.push({ term: { hashtags: options.filters.hashtag.toLowerCase() } });
      }

      if (options.filters.minLikes) {
        body.query.bool.filter.push({ range: { 'stats.likes': { gte: options.filters.minLikes } } });
      }

      if (options.filters.dateRange) {
        body.query.bool.filter.push({
          range: {
            createdAt: {
              gte: options.filters.dateRange.from?.toISOString(),
              lte: options.filters.dateRange.to?.toISOString()
            }
          }
        });
      }
    }

    // Add aggregations for faceted search
    body.aggs = {
      types: {
        terms: { field: '_index' }
      },
      users: {
        terms: { field: 'userId' }
      },
      hashtags: {
        terms: { field: 'hashtags.keyword', size: 10 }
      },
      date_histogram: {
        date_histogram: {
          field: 'createdAt',
          calendar_interval: 'month'
        }
      }
    };

    return body;
  }

  private async processSearchResults(body: any): Promise<SearchResult[]> {
    const results: SearchResult[] = [];

    for (const hit of body.hits.hits) {
      let type: SearchResult['type'];
      let data: any;

      switch (hit._index) {
        case ELASTICSEARCH_INDICES.POSTS:
          type = 'post';
          data = await postRepository.findById(hit._id);
          break;
        case ELASTICSEARCH_INDICES.USERS:
          type = 'user';
          data = await authRepository.findById(hit._id);
          break;
        case ELASTICSEARCH_INDICES.HASHTAGS:
          type = 'hashtag';
          data = { name: hit._source.name, count: hit._source.count };
          break;
        default:
          continue;
      }

      if (data) {
        results.push({
          type,
          id: hit._id,
          score: hit._score,
          data: {
            ...data,
            _score: hit._score
          }
        });
      }
    }

    return results;
  }

  private async fallbackSearch(
    query: string,
    page: number,
    limit: number,
    options: SearchOptions
  ): Promise<{ results: SearchResult[]; total: number }> {
    const results: SearchResult[] = [];
    let total = 0;

    // Search posts
    if (!options.filters?.type || options.filters.type.includes('post')) {
      const postsResult = await this.fallbackPostSearch(query, page, limit, options.filters);
      postsResult.posts.forEach(post => {
        results.push({
          type: 'post',
          id: post.id,
          score: this.calculateRelevanceScore(post, query),
          data: post
        });
      });
      total += postsResult.total;
    }

    // Search users
    if (!options.filters?.type || options.filters.type.includes('user')) {
      const usersResult = await this.fallbackUserSearch(query, page, limit, options.filters);
      usersResult.users.forEach(user => {
        results.push({
          type: 'user',
          id: user.id,
          score: this.calculateRelevanceScore(user, query),
          data: user
        });
      });
      total += usersResult.total;
    }

    // Sort by score and paginate
    results.sort((a, b) => b.score - a.score);
    const paginatedResults = results.slice((page - 1) * limit, page * limit);

    return { results: paginatedResults, total };
  }

  private async fallbackPostSearch(
    query: string,
    page: number,
    limit: number,
    filters?: any
  ): Promise<{ posts: any[]; total: number }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE deleted = false';
    const values: any[] = [];

    if (query) {
      whereClause += ' AND (content ILIKE $1 OR hashtags::text ILIKE $1)';
      values.push(`%${query}%`);
    }

    if (filters?.userId) {
      whereClause += ` AND user_id = $${values.length + 1}`;
      values.push(filters.userId);
    }

    if (filters?.hashtag) {
      whereClause += ` AND $${values.length + 1} = ANY(hashtags)`;
      values.push(filters.hashtag.toLowerCase());
    }

    const countQuery = `SELECT COUNT(*) FROM posts ${whereClause}`;
    const dataQuery = `
      SELECT * FROM posts 
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      postRepository.query(countQuery, values.slice(0, -2)),
      postRepository.query(dataQuery, values)
    ]);

    return {
      posts: dataResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }

  private async fallbackUserSearch(
    query: string,
    page: number,
    limit: number,
    filters?: any
  ): Promise<{ users: any[]; total: number }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE is_active = true';
    const values: any[] = [];

    if (query) {
      whereClause += ' AND (username ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1 OR bio ILIKE $1)';
      values.push(`%${query}%`);
    }

    const countQuery = `SELECT COUNT(*) FROM users ${whereClause}`;
    const dataQuery = `
      SELECT * FROM users 
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      authRepository.query(countQuery, values.slice(0, -2)),
      authRepository.query(dataQuery, values)
    ]);

    return {
      users: dataResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }

  private async fallbackAutocomplete(
    query: string,
    limit: number,
    types: ('user' | 'hashtag')[]
  ): Promise<AutocompleteResult[]> {
    const results: AutocompleteResult[] = [];

    if (types.includes('user')) {
      const users = await authRepository.searchUsers(query, 1, limit);
      users.forEach(user => {
        results.push({
          type: 'user',
          text: user.username,
          score: 1,
          count: 1
        });
      });
    }

    if (types.includes('hashtag') && query.startsWith('#')) {
      const hashtag = query.slice(1);
      const posts = await postRepository.findByHashtag(hashtag, 1, 1);
      if (posts.length > 0) {
        results.push({
          type: 'hashtag',
          text: `#${hashtag}`,
          score: posts.length,
          count: posts.length
        });
      }
    }

    return results.slice(0, limit);
  }

  private async fallbackHashtagSearch(
    query: string,
    page: number,
    limit: number
  ): Promise<{ hashtags: any[]; total: number }> {
    const offset = (page - 1) * limit;
    const posts = await postRepository.findByHashtag(query, page, limit);

    // Simple hashtag aggregation
    const hashtagMap = new Map<string, number>();
    posts.forEach(post => {
      post.hashtags?.forEach((tag: string) => {
        hashtagMap.set(tag, (hashtagMap.get(tag) || 0) + 1);
      });
    });

    const hashtags = Array.from(hashtagMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(offset, offset + limit);

    return {
      hashtags,
      total: hashtagMap.size
    };
  }

  private calculateRelevanceScore(item: any, query: string): number {
    let score = 0;
    const queryTerms = query.toLowerCase().split(' ');

    // Simple relevance scoring based on term frequency
    if (item.content) {
      const content = item.content.toLowerCase();
      queryTerms.forEach(term => {
        if (content.includes(term)) {
          score += term.length * 2;
        }
      });
    }

    if (item.username) {
      const username = item.username.toLowerCase();
      queryTerms.forEach(term => {
        if (username.includes(term)) {
          score += term.length * 3;
        }
      });
    }

    if (item.hashtags) {
      const hashtags = item.hashtags.map((h: string) => h.toLowerCase());
      queryTerms.forEach(term => {
        if (hashtags.includes(term)) {
          score += term.length * 4;
        }
      });
    }

    return score;
  }

  private async logSearchAnalytics(analytics: SearchAnalytics): Promise<void> {
    try {
      // Publish search analytics event
      await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'SEARCH_ANALYTICS',
          ...analytics,
          timestamp: analytics.timestamp.toISOString()
        })),
        attributes: {
          event_type: 'SEARCH_ANALYTICS',
          user_id: analytics.userId || 'anonymous'
        }
      });
    } catch (error) {
      console.error('Failed to log search analytics:', error);
    }
  }
}

export const searchService = new SearchService();