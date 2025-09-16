import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const InitSchemaMigration: Migration = {
  name: '001-init-schema',
  up: async (db: any) => {
    logger.info('Running migration: 001-init-schema (UP)');

    // Create users table
    await db.query(`
      CREATE TABLE users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(100) UNIQUE NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        is_verified BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        auth_provider VARCHAR(50) DEFAULT 'email',
        provider_id VARCHAR(255),
        profile_picture VARCHAR(500),
        bio TEXT,
        website VARCHAR(500),
        location VARCHAR(200),
        date_of_birth DATE,
        phone_number VARCHAR(20),
        email_verified_at TIMESTAMP,
        last_login_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_users_email (email),
        INDEX idx_users_username (username),
        INDEX idx_users_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create posts table
    await db.query(`
      CREATE TABLE posts (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        content TEXT NOT NULL,
        media_urls JSON,
        type VARCHAR(50) DEFAULT 'post',
        privacy VARCHAR(20) DEFAULT 'public',
        is_published BOOLEAN DEFAULT TRUE,
        likes_count INT DEFAULT 0,
        comments_count INT DEFAULT 0,
        shares_count INT DEFAULT 0,
        view_count INT DEFAULT 0,
        tags JSON,
        mentions JSON,
        location POINT SRID 4326,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        INDEX idx_posts_user_id (user_id),
        INDEX idx_posts_created_at (created_at),
        INDEX idx_posts_type (type),
        INDEX idx_posts_privacy (privacy),
        SPATIAL INDEX idx_posts_location (location),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create comments table
    await db.query(`
      CREATE TABLE comments (
        id VARCHAR(36) PRIMARY KEY,
        post_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        parent_id VARCHAR(36),
        content TEXT NOT NULL,
        likes_count INT DEFAULT 0,
        is_edited BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at TIMESTAMP NULL,
        INDEX idx_comments_post_id (post_id),
        INDEX idx_comments_user_id (user_id),
        INDEX idx_comments_parent_id (parent_id),
        INDEX idx_comments_created_at (created_at),
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create likes table
    await db.query(`
      CREATE TABLE likes (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        post_id VARCHAR(36),
        comment_id VARCHAR(36),
        type VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE INDEX idx_likes_unique (user_id, post_id, comment_id),
        INDEX idx_likes_user_id (user_id),
        INDEX idx_likes_post_id (post_id),
        INDEX idx_likes_comment_id (comment_id),
        INDEX idx_likes_created_at (created_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
        CHECK (
          (post_id IS NOT NULL AND comment_id IS NULL) OR
          (post_id IS NULL AND comment_id IS NOT NULL)
        )
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create followers table
    await db.query(`
      CREATE TABLE followers (
        id VARCHAR(36) PRIMARY KEY,
        follower_id VARCHAR(36) NOT NULL,
        following_id VARCHAR(36) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE INDEX idx_followers_unique (follower_id, following_id),
        INDEX idx_followers_follower_id (follower_id),
        INDEX idx_followers_following_id (following_id),
        INDEX idx_followers_created_at (created_at),
        FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create notifications table
    await db.query(`
      CREATE TABLE notifications (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        type VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        data JSON,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_notifications_user_id (user_id),
        INDEX idx_notifications_type (type),
        INDEX idx_notifications_is_read (is_read),
        INDEX idx_notifications_created_at (created_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create messages table
    await db.query(`
      CREATE TABLE messages (
        id VARCHAR(36) PRIMARY KEY,
        sender_id VARCHAR(36) NOT NULL,
        receiver_id VARCHAR(36) NOT NULL,
        content TEXT NOT NULL,
        message_type VARCHAR(50) DEFAULT 'text',
        media_url VARCHAR(500),
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_messages_sender_id (sender_id),
        INDEX idx_messages_receiver_id (receiver_id),
        INDEX idx_messages_created_at (created_at),
        INDEX idx_messages_is_read (is_read),
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Create sessions table
    await db.query(`
      CREATE TABLE sessions (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        token VARCHAR(500) NOT NULL,
        device_info JSON,
        ip_address VARCHAR(45),
        user_agent VARCHAR(500),
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_sessions_user_id (user_id),
        INDEX idx_sessions_token (token(255)),
        INDEX idx_sessions_expires_at (expires_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    logger.info('Migration 001-init-schema completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 001-init-schema (DOWN)');

    // Drop tables in reverse order to handle foreign key constraints
    await db.query('DROP TABLE IF EXISTS sessions');
    await db.query('DROP TABLE IF EXISTS messages');
    await db.query('DROP TABLE IF EXISTS notifications');
    await db.query('DROP TABLE IF EXISTS followers');
    await db.query('DROP TABLE IF EXISTS likes');
    await db.query('DROP TABLE IF EXISTS comments');
    await db.query('DROP TABLE IF EXISTS posts');
    await db.query('DROP TABLE IF EXISTS users');

    logger.info('Migration 001-init-schema rolled back successfully');
  }
};

export default InitSchemaMigration;