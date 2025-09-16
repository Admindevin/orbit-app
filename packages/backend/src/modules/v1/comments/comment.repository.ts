import { IComment, Comment } from './comment.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';

export interface CreateCommentData {
  userId: string;
  postId: string;
  parentCommentId?: string;
  content: string;
  media?: IComment['media'];
  mentions?: string[];
}

export interface UpdateCommentData {
  content?: string;
  media?: IComment['media'];
  mentions?: string[];
}

export class CommentRepository {
  private pool = createCloudSQLPool();

  async createComment(commentData: CreateCommentData): Promise<IComment> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        INSERT INTO comments (user_id, post_id, parent_comment_id, content, media, mentions, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        commentData.userId,
        commentData.postId,
        commentData.parentCommentId || null,
        commentData.content,
        commentData.media ? JSON.stringify(commentData.media) : null,
        commentData.mentions ? commentData.mentions : []
      ];
      
      const result = await client.query(query, values);
      
      // If this is a reply, increment the parent comment's reply count
      if (commentData.parentCommentId) {
        await this.incrementStats(commentData.parentCommentId, 'replies');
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

  async findById(id: string): Promise<IComment | null> {
    const query = 'SELECT * FROM comments WHERE id = $1 AND is_deleted = false';
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async findByPostId(postId: string, page: number = 1, limit: number = 50): Promise<IComment[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT c.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.post_id = $1 AND c.parent_comment_id IS NULL AND c.is_deleted = false
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [postId, limit, offset]);
    return result.rows;
  }

  async findReplies(commentId: string, page: number = 1, limit: number = 20): Promise<IComment[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT c.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.parent_comment_id = $1 AND c.is_deleted = false
      ORDER BY c.created_at ASC
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [commentId, limit, offset]);
    return result.rows;
  }

  async updateComment(id: string, updateData: UpdateCommentData): Promise<IComment> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const fields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      Object.entries(updateData).forEach(([key, value]) => {
        if (value !== undefined) {
          if (key === 'media') {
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
        UPDATE comments 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount} AND is_deleted = false
        RETURNING *
      `;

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

  async deleteComment(id: string): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // First get the comment to check if it has a parent
      const comment = await this.findById(id);
      if (!comment) {
        throw new Error('Comment not found');
      }
      
      const query = `
        UPDATE comments 
        SET is_deleted = true, deleted_at = NOW(), updated_at = NOW()
        WHERE id = $1
      `;
      
      await client.query(query, [id]);
      
      // If this was a reply, decrement the parent comment's reply count
      if (comment.parent_comment_id) {
        await this.decrementStats(comment.parent_comment_id, 'replies');
      }
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async incrementStats(commentId: string, field: keyof IComment['stats']): Promise<void> {
    const validFields = ['likes', 'replies'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE comments SET stats.${field} = stats.${field} + 1 WHERE id = $1`;
    await this.pool.query(query, [commentId]);
  }

  async decrementStats(commentId: string, field: keyof IComment['stats']): Promise<void> {
    const validFields = ['likes', 'replies'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE comments SET stats.${field} = GREATEST(0, stats.${field} - 1) WHERE id = $1`;
    await this.pool.query(query, [commentId]);
  }

  async getCommentCount(postId: string): Promise<number> {
    const query = 'SELECT COUNT(*) FROM comments WHERE post_id = $1 AND is_deleted = false';
    const result = await this.pool.query(query, [postId]);
    return parseInt(result.rows[0].count);
  }

  async getUserComments(userId: string, page: number = 1, limit: number = 20): Promise<IComment[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT c.*, p.content as post_content
      FROM comments c
      LEFT JOIN posts p ON c.post_id = p.id
      WHERE c.user_id = $1 AND c.is_deleted = false AND p.is_deleted = false
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  async getCommentWithReplies(commentId: string): Promise<{ comment: IComment; replies: IComment[] }> {
    const comment = await this.findById(commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    const replies = await this.findReplies(commentId, 1, 50);
    
    return {
      comment,
      replies
    };
  }
}

export const commentRepository = new CommentRepository();