import { IUser, User } from './auth.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  bio?: string;
  website?: string;
  location?: string;
  dateOfBirth?: Date;
  avatar?: string;
  preferences?: Partial<IUser['preferences']>;
  socialLinks?: Partial<IUser['socialLinks']>;
}

export class AuthRepository {
  private pool = createCloudSQLPool();

  async createUser(userData: CreateUserData): Promise<IUser> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        INSERT INTO users (username, email, password, first_name, last_name, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        userData.username,
        userData.email.toLowerCase(),
        userData.password,
        userData.firstName,
        userData.lastName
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

  async findByEmail(email: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE email = $1 AND is_active = true';
    const result = await this.pool.query(query, [email.toLowerCase()]);
    return result.rows[0] || null;
  }

  async findByUsername(username: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE username = $1 AND is_active = true';
    const result = await this.pool.query(query, [username]);
    return result.rows[0] || null;
  }

  async findById(id: string): Promise<IUser | null> {
    const query = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async findByEmailOrUsername(identifier: string): Promise<IUser | null> {
    const query = `
      SELECT * FROM users 
      WHERE (email = $1 OR username = $2) 
      AND is_active = true
    `;
    const result = await this.pool.query(query, [identifier.toLowerCase(), identifier]);
    return result.rows[0] || null;
  }

  async updateUser(id: string, updateData: UpdateUserData): Promise<IUser> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async updateLastLogin(id: string): Promise<void> {
    const query = 'UPDATE users SET last_login = NOW() WHERE id = $1';
    await this.pool.query(query, [id]);
  }

  async deactivateUser(id: string): Promise<void> {
    const query = 'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1';
    await this.pool.query(query, [id]);
  }

  async updatePassword(id: string, newPassword: string): Promise<void> {
    const query = 'UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2';
    await this.pool.query(query, [newPassword, id]);
  }

  async verifyEmail(id: string): Promise<void> {
    const query = 'UPDATE users SET is_verified = true, updated_at = NOW() WHERE id = $1';
    await this.pool.query(query, [id]);
  }

  async incrementStats(userId: string, field: keyof IUser['stats']): Promise<void> {
    const validFields = ['postCount', 'followerCount', 'followingCount', 'likeCount'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE users SET stats.${field} = stats.${field} + 1 WHERE id = $1`;
    await this.pool.query(query, [userId]);
  }

  async decrementStats(userId: string, field: keyof IUser['stats']): Promise<void> {
    const validFields = ['postCount', 'followerCount', 'followingCount', 'likeCount'];
    
    if (!validFields.includes(field)) {
      throw new Error(`Invalid field: ${field}`);
    }

    const query = `UPDATE users SET stats.${field} = GREATEST(0, stats.${field} - 1) WHERE id = $1`;
    await this.pool.query(query, [userId]);
  }

  async searchUsers(query: string, limit: number = 10, offset: number = 0): Promise<IUser[]> {
    const searchQuery = `
      SELECT * FROM users 
      WHERE (username ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1) 
      AND is_active = true
      ORDER BY username
      LIMIT $2 OFFSET $3
    `;
    
    const result = await this.pool.query(searchQuery, [`%${query}%`, limit, offset]);
    return result.rows;
  }

  async getUserStats(userId: string): Promise<IUser['stats']> {
    const query = 'SELECT stats FROM users WHERE id = $1';
    const result = await this.pool.query(query, [userId]);
    return result.rows[0]?.stats || {
      postCount: 0,
      followerCount: 0,
      followingCount: 0,
      likeCount: 0
    };
  }
}

export const authRepository = new AuthRepository();