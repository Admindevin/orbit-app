import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const IndexesMigration: Migration = {
  name: '004-indexes',
  up: async (db: any) => {
    logger.info('Running migration: 004-indexes (UP)');

    // Composite indexes for better query performance
    await db.query(`
      -- Users table indexes
      CREATE INDEX IF NOT EXISTS idx_users_created_active ON users(created_at, is_active);
      CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email, is_verified);
      CREATE INDEX IF NOT EXISTS idx_users_role_active ON users(role, is_active);
      
      -- Posts table indexes
      CREATE INDEX IF NOT EXISTS idx_posts_user_created ON posts(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_posts_type_privacy ON posts(type, privacy);
      CREATE INDEX IF NOT EXISTS idx_posts_engagement_created ON posts(engagement_score, created_at);
      CREATE INDEX IF NOT EXISTS idx_posts_moderation_created ON posts(moderation_status, created_at);
      
      -- Comments table indexes
      CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments(post_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_comments_user_created ON comments(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_comments_parent_created ON comments(parent_id, created_at);
      
      -- Likes table indexes
      CREATE INDEX IF NOT EXISTS idx_likes_type_created ON likes(type, created_at);
      CREATE INDEX IF NOT EXISTS idx_likes_user_type ON likes(user_id, type);
      
      -- Followers table indexes
      CREATE INDEX IF NOT EXISTS idx_followers_created ON followers(created_at);
      CREATE INDEX IF NOT EXISTS idx_followers_follower_created ON followers(follower_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_followers_following_created ON followers(following_id, created_at);
      
      -- Notifications table indexes
      CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
      CREATE INDEX IF NOT EXISTS idx_notifications_type_created ON notifications(type, created_at);
      
      -- Messages table indexes
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(
        LEAST(sender_id, receiver_id),
        GREATEST(sender_id, receiver_id),
        created_at
      );
      CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON messages(sender_id, receiver_id, created_at);
      
      -- Sessions table indexes
      CREATE INDEX IF NOT EXISTS idx_sessions_user_expires ON sessions(user_id, expires_at);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_active ON sessions(expires_at) WHERE expires_at > NOW();
    `);

    // Full-text search indexes
    await db.query(`
      -- Posts content search
      CREATE INDEX IF NOT EXISTS idx_posts_content_search ON posts USING GIN (
        to_tsvector('english', content)
      );
      
      -- Comments content search
      CREATE INDEX IF NOT EXISTS idx_comments_content_search ON comments USING GIN (
        to_tsvector('english', content)
      );
      
      -- Users search (username, first_name, last_name, bio)
      CREATE INDEX IF NOT EXISTS idx_users_search ON users USING GIN (
        to_tsvector('english', COALESCE(username, '') || ' ' || 
        COALESCE(first_name, '') || ' ' || 
        COALESCE(last_name, '') || ' ' || 
        COALESCE(bio, ''))
      );
    `);

    // Partial indexes for better performance
    await db.query(`
      -- Active users only
      CREATE INDEX IF NOT EXISTS idx_users_active ON users(id) WHERE is_active = TRUE;
      
      -- Published posts only
      CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(id) WHERE is_published = TRUE AND deleted_at IS NULL;
      
      -- Unread notifications only
      CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(id) WHERE is_read = FALSE;
      
      -- Valid sessions only
      CREATE INDEX IF NOT EXISTS idx_sessions_valid ON sessions(id) WHERE expires_at > NOW();
    `);

    logger.info('Migration 004-indexes completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 004-indexes (DOWN)');

    // Drop composite indexes
    await db.query(`
      DROP INDEX IF EXISTS idx_users_created_active;
      DROP INDEX IF EXISTS idx_users_email_verified;
      DROP INDEX IF EXISTS idx_users_role_active;
      
      DROP INDEX IF EXISTS idx_posts_user_created;
      DROP INDEX IF EXISTS idx_posts_type_privacy;
      DROP INDEX IF EXISTS idx_posts_engagement_created;
      DROP INDEX IF EXISTS idx_posts_moderation_created;
      
      DROP INDEX IF EXISTS idx_comments_post_created;
      DROP INDEX IF EXISTS idx_comments_user_created;
      DROP INDEX IF EXISTS idx_comments_parent_created;
      
      DROP INDEX IF EXISTS idx_likes_type_created;
      DROP INDEX IF EXISTS idx_likes_user_type;
      
      DROP INDEX IF EXISTS idx_followers_created;
      DROP INDEX IF EXISTS idx_followers_follower_created;
      DROP INDEX IF EXISTS idx_followers_following_created;
      
      DROP INDEX IF EXISTS idx_notifications_user_created;
      DROP INDEX IF EXISTS idx_notifications_user_read;
      DROP INDEX IF EXISTS idx_notifications_type_created;
      
      DROP INDEX IF EXISTS idx_messages_conversation;
      DROP INDEX IF EXISTS idx_messages_sender_receiver;
      
      DROP INDEX IF EXISTS idx_sessions_user_expires;
      DROP INDEX IF EXISTS idx_sessions_expires_active;
    `);

    // Drop full-text search indexes
    await db.query(`
      DROP INDEX IF EXISTS idx_posts_content_search;
      DROP INDEX IF EXISTS idx_comments_content_search;
      DROP INDEX IF EXISTS idx_users_search;
    `);

    // Drop partial indexes
    await db.query(`
      DROP INDEX IF EXISTS idx_users_active;
      DROP INDEX IF EXISTS idx_posts_published;
      DROP INDEX IF EXISTS idx_notifications_unread;
      DROP INDEX IF EXISTS idx_sessions_valid;
    `);

    logger.info('Migration 004-indexes rolled back successfully');
  }
};

export default IndexesMigration;