import { ILike, Like } from './like.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';

export interface CreateLikeData {
  userId: string;
  postId?: string;
  commentId?: string;
  type: 'post' | 'comment';
}

export class LikeRepository {
  private pool = createCloudSQLPool();

  async createLike(likeData: CreateLikeData): Promise<ILike> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check if like already exists
      const existingLike = await this.hasLiked(likeData.userId, likeData.postId || likeData.commentId!, likeData.type);
      if (existingLike) {
        throw new Error('Already liked');
      }

      const query = `
        INSERT INTO likes (user_id, post_id, comment_id, type, created_at, updated_at)
        VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        likeData.userId,
        likeData.postId || null,
        likeData.commentId || null,
        likeData.type
      ];
      
      const result = await client.query(query, values);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteLike(userId: string, targetId: string, type: 'post' | 'comment'): Promise<boolean> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const field = type === 'post' ? 'post_id' : 'comment_id';
      const query = `
        DELETE FROM likes 
        WHERE user_id = $1 AND ${field} = $2
        RETURNING *
      `;
      
      const result = await client.query(query, [userId, targetId]);
      
      await client.query('COMMIT');
      return result.rowCount > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async hasLiked(userId: string, targetId: string, type: 'post' | 'comment'): Promise<boolean> {
    const field = type === 'post' ? 'post_id' : 'comment_id';
    const query = `
      SELECT 1 FROM likes 
      WHERE user_id = $1 AND ${field} = $2
    `;
    
    const result = await this.pool.query(query, [userId, targetId]);
    return result.rowCount > 0;
  }

  async getLikesCount(targetId: string, type: 'post' | 'comment'): Promise<number> {
    const field = type === 'post' ? 'post_id' : 'comment_id';
    const query = `SELECT COUNT(*) FROM likes WHERE ${field} = $1`;
    
    const result = await this.pool.query(query, [targetId]);
    return parseInt(result.rows[0].count);
  }

  async getLikers(targetId: string, type: 'post' | 'comment', page: number = 1, limit: number = 20): Promise<any[]> {
    const offset = (page - 1) * limit;
    const field = type === 'post' ? 'post_id' : 'comment_id';
    
    const query = `
      SELECT l.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM likes l
      LEFT JOIN users u ON l.user_id = u.id
      WHERE l.${field} = $1
      ORDER BY l.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(query, [targetId, limit, offset]);
    return result.rows;
  }

  async getUserLikedPosts(userId: string, page: number = 1, limit: number = 20): Promise<any[]> {
    const offset = (page - 1) * limit;
    
    const query = `
      SELECT l.*, p.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM likes l
      LEFT JOIN posts p ON l.post_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE l.user_id = $1 AND l.type = 'post' AND p.is_deleted = false
      ORDER BY l.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  async getUserLikedComments(userId: string, page: number = 1, limit: number = 20): Promise<any[]> {
    const offset = (page - 1) * limit;
    
    const query = `
      SELECT l.*, c.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM likes l
      LEFT JOIN comments c ON l.comment_id = c.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE l.user_id = $1 AND l.type = 'comment' AND c.is_deleted = false
      ORDER BY l.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  async getRecentLikes(userId: string, limit: number = 10): Promise<any[]> {
    const query = `
      SELECT l.*, 
             CASE 
               WHEN l.type = 'post' THEN p.content
               WHEN l.type = 'comment' THEN c.content
             END as content,
             CASE 
               WHEN l.type = 'post' THEN p.user_id
               WHEN l.type = 'comment' THEN c.user_id
             END as content_owner_id,
             u.username, u.first_name, u.last_name, u.avatar
      FROM likes l
      LEFT JOIN posts p ON l.post_id = p.id AND l.type = 'post'
      LEFT JOIN comments c ON l.comment_id = c.id AND l.type = 'comment'
      LEFT JOIN users u ON l.user_id = u.id
      WHERE (p.user_id = $1 OR c.user_id = $1) 
        AND l.user_id != $1
        AND (p.is_deleted = false OR c.is_deleted = false)
      ORDER BY l.created_at DESC
      LIMIT $2
    `;
    
    const result = await this.pool.query(query, [userId, limit]);
    return result.rows;
  }

  async bulkHasLiked(userId: string, targetIds: string[], type: 'post' | 'comment'): Promise<Record<string, boolean>> {
    if (targetIds.length === 0) {
      return {};
    }

    const field = type === 'post' ? 'post_id' : 'comment_id';
    const query = `
      SELECT ${field} as target_id 
      FROM likes 
      WHERE user_id = $1 AND ${field} = ANY($2)
    `;
    
    const result = await this.pool.query(query, [userId, targetIds]);
    
    const likedMap: Record<string, boolean> = {};
    targetIds.forEach(id => {
      likedMap[id] = false;
    });
    
    result.rows.forEach((row: any) => {
      likedMap[row.target_id] = true;
    });
    
    return likedMap;
  }
}

export const likeRepository = new LikeRepository();