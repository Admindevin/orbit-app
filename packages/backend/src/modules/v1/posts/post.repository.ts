import { IPost, Post } from './post.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';
import { createElasticsearchClient, ELASTICSEARCH_INDICES } from '../../../../config/elasticsearch.config';

export interface CreatePostData {
  userId: string;
  content: string;
  media?: IPost['media'];
  hashtags?: string[];
  mentions?: string[];
  location?: IPost['location'];
  privacy?: IPost['privacy'];
}

export interface UpdatePostData {
  content?: string;
  media?: IPost['media'];
  hashtags?: string[];
  mentions?: string[];
  location?: IPost['location'];
  privacy?: IPost['privacy'];
}

export interface PostFilter {
  userId?: string;
  hashtag?: string;
  location?: string;
  privacy?: string;
  isDeleted?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export class PostRepository {
  private pool = createCloudSQLPool();
  private esClient = createElasticsearchClient();

  async createPost(postData: CreatePostData): Promise<IPost> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        INSERT INTO posts (user_id, content, media, hashtags, mentions, location, privacy, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        postData.userId,
        postData.content,
        postData.media ? JSON.stringify(postData.media) : null,
        postData.hashtags ? postData.hashtags : [],
        postData.mentions ? postData.mentions : [],
        postData.location ? JSON.stringify(postData.location) : null,
        postData.privacy || 'public'
      ];
      
      const result = await client.query(query, values);
      
      // Index in Elasticsearch
      await this.indexPostInElasticsearch(result.rows[0]);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findById(id: string): Promise<IPost | null> {
    const query = 'SELECT * FROM posts WHERE id = $1 AND is_deleted = false';
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async findByUserId(userId: string, page: number = 1, limit: number = 20): Promise<IPost[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM posts 
      WHERE user_id = $1 AND is_deleted = false 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  async updatePost(id: string, updateData: UpdatePostData): Promise<IPost> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const fields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      Object.entries(updateData).forEach(([key, value]) => {
        if (value !== undefined) {
          if (key === 'media' || key === 'location') {
            fields.push(`${key} = $${paramCount}`);
            values.push(JSON.stringify(value));
          } else {
            fields.push(`${key} = $${paramCount}`);
            values.push(value);
          }
          paramCount++;
        }
      });

      if (fields.length === 0) {
        throw new Error('No valid fields to update');
      }

      fields.push('is_edited = true');
      fields.push('edited_at = NOW()');
      fields.push('updated_at = NOW()');
      
      values.push(id);

      const query = `
        UPDATE posts 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount} AND is_deleted = false
        RETURNING *
      `;

      const result = await client.query(query, values);
      
      // Update Elasticsearch index
      if (result.rows[0]) {
        await this.indexPostInElasticsearch(result.rows[0]);
      }
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async deletePost(id: string): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        UPDATE posts 
        SET is_deleted = true, deleted_at = NOW(), updated_at = NOW()
        WHERE id = $1
      `;
      
      await client.query(query, [id]);
      
      // Remove from Elasticsearch
      await this.removePostFromElasticsearch(id);
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async incrementStats(postId: string, field: keyof IPost['stats']): Promise<void> {
    const validFields = ['likes', 'comments', 'shares', 'views', 'bookmarks'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE posts SET stats.${field} = stats.${field} + 1 WHERE id = $1`;
    await this.pool.query(query, [postId]);
  }

  async decrementStats(postId: string, field: keyof IPost['stats']): Promise<void> {
    const validFields = ['likes', 'comments', 'shares', 'views', 'bookmarks'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE posts SET stats.${field} = GREATEST(0, stats.${field} - 1) WHERE id = $1`;
    await this.pool.query(query, [postId]);
  }

  async searchPosts(query: string, page: number = 1, limit: number = 20): Promise<IPost[]> {
    try {
      const { body } = await this.esClient.search({
        index: ELASTICSEARCH_INDICES.POSTS,
        body: {
          query: {
            multi_match: {
              query: query,
              fields: ['content', 'hashtags'],
              fuzziness: 'AUTO'
            }
          },
          sort: [
            { _score: { order: 'desc' } },
            { createdAt: { order: 'desc' } }
          ],
          from: (page - 1) * limit,
          size: limit
        }
      });

      const postIds = body.hits.hits.map((hit: any) => hit._id);
      
      if (postIds.length === 0) {
        return [];
      }

      const dbQuery = `
        SELECT * FROM posts 
        WHERE id = ANY($1) AND is_deleted = false 
        ORDER BY array_position($1, id)
      `;
      
      const result = await this.pool.query(dbQuery, [postIds]);
      return result.rows;
    } catch (error) {
      console.error('Elasticsearch search failed:', error);
      // Fallback to database search
      return this.fallbackSearch(query, page, limit);
    }
  }

  private async fallbackSearch(query: string, page: number, limit: number): Promise<IPost[]> {
    const offset = (page - 1) * limit;
    const searchQuery = `
      SELECT * FROM posts 
      WHERE (content ILIKE $1 OR hashtags::text ILIKE $1) 
      AND is_deleted = false
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(searchQuery, [`%${query}%`, limit, offset]);
    return result.rows;
  }

  async findPopularPosts(limit: number = 10): Promise<IPost[]> {
    const query = `
      SELECT * FROM posts 
      WHERE is_deleted = false 
      ORDER BY (stats->>'likes')::int DESC, (stats->>'comments')::int DESC, created_at DESC
      LIMIT $1
    `;
    
    const result = await this.pool.query(query, [limit]);
    return result.rows;
  }

  async findByHashtag(hashtag: string, page: number = 1, limit: number = 20): Promise<IPost[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM posts 
      WHERE $1 = ANY(hashtags) AND is_deleted = false 
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(query, [hashtag.toLowerCase(), limit, offset]);
    return result.rows;
  }

  async getFeedPosts(userId: string, page: number = 1, limit: number = 20): Promise<IPost[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT p.* FROM posts p
      LEFT JOIN followers f ON p.user_id = f.following_id
      WHERE (f.follower_id = $1 OR p.user_id = $1) 
      AND p.is_deleted = false 
      AND p.privacy IN ('public', 'friends')
      ORDER BY p.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  private async indexPostInElasticsearch(post: IPost): Promise<void> {
    try {
      await this.esClient.index({
        index: ELASTICSEARCH_INDICES.POSTS,
        id: post.id,
        body: {
          content: post.content,
          hashtags: post.hashtags,
          userId: post.userId,
          createdAt: post.createdAt,
          updatedAt: post.updatedAt
        }
      });
    } catch (error) {
      console.error('Failed to index post in Elasticsearch:', error);
    }
  }

  private async removePostFromElasticsearch(postId: string): Promise<void> {
    try {
      await this.esClient.delete({
        index: ELASTICSEARCH_INDICES.POSTS,
        id: postId
      });
    } catch (error) {
      console.error('Failed to remove post from Elasticsearch:', error);
    }
  }

  async getPostStats(postId: string): Promise<IPost['stats']> {
    const query = 'SELECT stats FROM posts WHERE id = $1';
    const result = await this.pool.query(query, [postId]);
    return result.rows[0]?.stats || {
      likes: 0,
      comments: 0,
      shares: 0,
      views: 0,
      bookmarks: 0
    };
  }
}

export const postRepository = new PostRepository();