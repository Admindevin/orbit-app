import { IMessage, Message, MessageType, MessageStatus } from './message.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';

export interface CreateMessageData {
  conversationId: string;
  senderId: string;
  type: MessageType;
  content?: string;
  media?: IMessage['media'];
  replyTo?: string;
  mentions?: string[];
  expiresAt?: Date;
}

export interface UpdateMessageData {
  content?: string;
  media?: IMessage['media'];
  status?: MessageStatus;
}

export interface MessageFilter {
  conversationId?: string;
  senderId?: string;
  type?: MessageType;
  status?: MessageStatus;
  deleted?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export class MessageRepository {
  private pool = createCloudSQLPool();

  async createMessage(messageData: CreateMessageData): Promise<IMessage> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        INSERT INTO messages (conversation_id, sender_id, type, content, media, reply_to, mentions, status, expires_at, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        messageData.conversationId,
        messageData.senderId,
        messageData.type,
        messageData.content || null,
        messageData.media ? JSON.stringify(messageData.media) : null,
        messageData.replyTo || null,
        messageData.mentions ? messageData.mentions : [],
        'SENT',
        messageData.expiresAt || null
      ];
      
      const result = await client.query(query, values);
      
      // Update conversation last message and timestamp
      await this.updateConversationLastMessage(messageData.conversationId, result.rows[0].id);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findById(id: string): Promise<IMessage | null> {
    const query = `
      SELECT m.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1 AND m.deleted = false
    `;
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async findByConversationId(conversationId: string, page: number = 1, limit: number = 50): Promise<IMessage[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT m.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.conversation_id = $1 AND m.deleted = false
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [conversationId, limit, offset]);
    return result.rows;
  }

  async updateMessage(id: string, updateData: UpdateMessageData): Promise<IMessage> {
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

      // If content is being updated, mark as edited
      if (updateData.content !== undefined) {
        fields.push('edited = true');
        fields.push('edited_at = NOW()');
      }

      fields.push('updated_at = NOW()');
      values.push(id);

      const query = `
        UPDATE messages 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount} AND deleted = false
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

  async deleteMessage(id: string): Promise<boolean> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        UPDATE messages 
        SET deleted = true, deleted_at = NOW(), updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;
      
      const result = await client.query(query, [id]);
      await client.query('COMMIT');
      return result.rowCount > 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async markAsRead(conversationId: string, userId: string): Promise<number> {
    const query = `
      UPDATE messages 
      SET status = 'READ', updated_at = NOW()
      WHERE conversation_id = $1 AND sender_id != $2 AND status IN ('SENT', 'DELIVERED')
      RETURNING *
    `;
    const result = await this.pool.query(query, [conversationId, userId]);
    return result.rowCount;
  }

  async markAsDelivered(messageIds: string[]): Promise<number> {
    if (messageIds.length === 0) {
      return 0;
    }

    const query = `
      UPDATE messages 
      SET status = 'DELIVERED', updated_at = NOW()
      WHERE id = ANY($1) AND status = 'SENT'
      RETURNING *
    `;
    const result = await this.pool.query(query, [messageIds]);
    return result.rowCount;
  }

  async addReaction(messageId: string, userId: string, emoji: string): Promise<IMessage> {
    const query = `
      UPDATE messages 
      SET reactions = jsonb_set(
        COALESCE(reactions, '{}'::jsonb),
        ARRAY[$2],
        $3,
        true
      ), updated_at = NOW()
      WHERE id = $1 AND deleted = false
      RETURNING *
    `;
    const result = await this.pool.query(query, [messageId, userId, JSON.stringify(emoji)]);
    return result.rows[0];
  }

  async removeReaction(messageId: string, userId: string): Promise<IMessage> {
    const query = `
      UPDATE messages 
      SET reactions = reactions - $2, updated_at = NOW()
      WHERE id = $1 AND deleted = false
      RETURNING *
    `;
    const result = await this.pool.query(query, [messageId, userId]);
    return result.rows[0];
  }

  async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    const query = `
      SELECT COUNT(*) 
      FROM messages 
      WHERE conversation_id = $1 AND sender_id != $2 AND status IN ('SENT', 'DELIVERED') AND deleted = false
    `;
    const result = await this.pool.query(query, [conversationId, userId]);
    return parseInt(result.rows[0].count);
  }

  async searchMessages(conversationId: string, query: string, page: number = 1, limit: number = 20): Promise<IMessage[]> {
    const offset = (page - 1) * limit;
    const searchQuery = `
      SELECT m.*, u.username, u.first_name, u.last_name, u.avatar 
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.conversation_id = $1 AND m.deleted = false AND m.content ILIKE $2
      ORDER BY m.created_at DESC
      LIMIT $3 OFFSET $4
    `;
    const result = await this.pool.query(searchQuery, [conversationId, `%${query}%`, limit, offset]);
    return result.rows;
  }

  async getMessageStats(conversationId: string): Promise<{ total: number; byType: Record<string, number> }> {
    const totalQuery = `
      SELECT COUNT(*) 
      FROM messages 
      WHERE conversation_id = $1 AND deleted = false
    `;
    
    const byTypeQuery = `
      SELECT type, COUNT(*) 
      FROM messages 
      WHERE conversation_id = $1 AND deleted = false
      GROUP BY type
    `;

    const [totalResult, byTypeResult] = await Promise.all([
      this.pool.query(totalQuery, [conversationId]),
      this.pool.query(byTypeQuery, [conversationId])
    ]);

    const byType: Record<string, number> = {};
    byTypeResult.rows.forEach((row: any) => {
      byType[row.type] = parseInt(row.count);
    });

    return {
      total: parseInt(totalResult.rows[0].count),
      byType
    };
  }

  private async updateConversationLastMessage(conversationId: string, messageId: string): Promise<void> {
    const query = `
      UPDATE conversations 
      SET last_message_id = $1, last_message_at = NOW(), updated_at = NOW()
      WHERE id = $2
    `;
    await this.pool.query(query, [messageId, conversationId]);
  }

  async cleanupExpiredMessages(): Promise<number> {
    const query = 'DELETE FROM messages WHERE expires_at <= NOW()';
    const result = await this.pool.query(query);
    return result.rowCount;
  }
}

export const messageRepository = new MessageRepository();