import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const AddColumnsMigration: Migration = {
  name: '003-add-columns',
  up: async (db: any) => {
    logger.info('Running migration: 003-add-columns (UP)');

    // Add new columns to users table
    await db.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'en',
        ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'UTC',
        ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'USD',
        ADD COLUMN IF NOT EXISTS theme VARCHAR(20) DEFAULT 'light',
        ADD COLUMN IF NOT EXISTS notification_settings JSON DEFAULT '{
          "email": true,
          "push": true,
          "sms": false,
          "newsletter": true
        }',
        ADD COLUMN IF NOT EXISTS privacy_settings JSON DEFAULT '{
          "profile": "public",
          "posts": "public",
          "followers": "public"
        }',
        ADD COLUMN IF NOT EXISTS social_links JSON,
        ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'none',
        ADD COLUMN IF NOT EXISTS account_tier VARCHAR(20) DEFAULT 'free',
        ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMP NULL;
    `);

    // Add new columns to posts table
    await db.query(`
      ALTER TABLE posts
        ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'en',
        ADD COLUMN IF NOT EXISTS sentiment_score FLOAT,
        ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64),
        ADD COLUMN IF NOT EXISTS moderation_status VARCHAR(20) DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS promoted BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS engagement_score FLOAT DEFAULT 0;
    `);

    // Add new columns to notifications table
    await db.query(`
      ALTER TABLE notifications
        ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal',
        ADD COLUMN IF NOT EXISTS action_url VARCHAR(500),
        ADD COLUMN IF NOT EXISTS category VARCHAR(100),
        ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP NULL;
    `);

    // Create new indexes
    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_users_language ON users(language);
      CREATE INDEX IF NOT EXISTS idx_users_account_tier ON users(account_tier);
      CREATE INDEX IF NOT EXISTS idx_posts_language ON posts(language);
      CREATE INDEX IF NOT EXISTS idx_posts_moderation_status ON posts(moderation_status);
      CREATE INDEX IF NOT EXISTS idx_posts_engagement_score ON posts(engagement_score);
      CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);
      CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON notifications(expires_at);
    `);

    logger.info('Migration 003-add-columns completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 003-add-columns (DOWN)');

    // Remove columns from users table
    await db.query(`
      ALTER TABLE users
        DROP COLUMN IF EXISTS language,
        DROP COLUMN IF EXISTS timezone,
        DROP COLUMN IF EXISTS currency,
        DROP COLUMN IF EXISTS theme,
        DROP COLUMN IF EXISTS notification_settings,
        DROP COLUMN IF EXISTS privacy_settings,
        DROP COLUMN IF EXISTS social_links,
        DROP COLUMN IF EXISTS verification_status,
        DROP COLUMN IF EXISTS account_tier,
        DROP COLUMN IF EXISTS subscription_ends_at;
    `);

    // Remove columns from posts table
    await db.query(`
      ALTER TABLE posts
        DROP COLUMN IF EXISTS language,
        DROP COLUMN IF EXISTS sentiment_score,
        DROP COLUMN IF EXISTS content_hash,
        DROP COLUMN IF EXISTS moderation_status,
        DROP COLUMN IF EXISTS featured,
        DROP COLUMN IF EXISTS promoted,
        DROP COLUMN IF EXISTS engagement_score;
    `);

    // Remove columns from notifications table
    await db.query(`
      ALTER TABLE notifications
        DROP COLUMN IF EXISTS priority,
        DROP COLUMN IF EXISTS action_url,
        DROP COLUMN IF EXISTS category,
        DROP COLUMN IF EXISTS expires_at;
    `);

    // Drop indexes
    await db.query(`
      DROP INDEX IF EXISTS idx_users_language;
      DROP INDEX IF EXISTS idx_users_account_tier;
      DROP INDEX IF EXISTS idx_posts_language;
      DROP INDEX IF EXISTS idx_posts_moderation_status;
      DROP INDEX IF EXISTS idx_posts_engagement_score;
      DROP INDEX IF EXISTS idx_notifications_category;
      DROP INDEX IF EXISTS idx_notifications_expires_at;
    `);

    logger.info('Migration 003-add-columns rolled back successfully');
  }
};

export default AddColumnsMigration;