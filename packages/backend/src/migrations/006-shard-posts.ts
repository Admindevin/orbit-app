import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const ShardPostsMigration: Migration = {
  name: '006-shard-posts',
  up: async (db: any) => {
    logger.info('Running migration: 006-shard-posts (UP)');

    // Create additional posts shard tables for horizontal scaling
    for (let i = 5; i <= 8; i++) {
      await db.query(`
        CREATE TABLE posts_shard_${i} (
          LIKE posts INCLUDING ALL,
          CHECK (user_id % 8 = ${i - 1})
        ) INHERITS (posts);
      `);
    }

    // Update the insert trigger function to handle 8 shards
    await db.query(`
      CREATE OR REPLACE FUNCTION posts_insert_trigger()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.user_id % 8 = 0 THEN
          INSERT INTO posts_shard_1 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 1 THEN
          INSERT INTO posts_shard_2 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 2 THEN
          INSERT INTO posts_shard_3 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 3 THEN
          INSERT INTO posts_shard_4 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 4 THEN
          INSERT INTO posts_shard_5 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 5 THEN
          INSERT INTO posts_shard_6 VALUES (NEW.*);
        ELSIF NEW.user_id % 8 = 6 THEN
          INSERT INTO posts_shard_7 VALUES (NEW.*);
        ELSE
          INSERT INTO posts_shard_8 VALUES (NEW.*);
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create indexes on new shard tables
    for (let i = 5; i <= 8; i++) {
      await db.query(`
        CREATE INDEX idx_posts_shard_${i}_user_id ON posts_shard_${i}(user_id);
        CREATE INDEX idx_posts_shard_${i}_created_at ON posts_shard_${i}(created_at);
        CREATE INDEX idx_posts_shard_${i}_engagement ON posts_shard_${i}(engagement_score);
      `);
    }

    // Create partitioned view
    await db.query(`
      CREATE OR REPLACE VIEW posts_view AS
        SELECT * FROM posts_shard_1
        UNION ALL SELECT * FROM posts_shard_2
        UNION ALL SELECT * FROM posts_shard_3
        UNION ALL SELECT * FROM posts_shard_4
        UNION ALL SELECT * FROM posts_shard_5
        UNION ALL SELECT * FROM posts_shard_6
        UNION ALL SELECT * FROM posts_shard_7
        UNION ALL SELECT * FROM posts_shard_8;
    `);

    // Create materialized view for trending posts
    await db.query(`
      CREATE MATERIALIZED VIEW trending_posts AS
      SELECT 
        p.*,
        u.username,
        u.profile_picture,
        (p.likes_count * 0.4 + p.comments_count * 0.3 + p.shares_count * 0.2 + p.view_count * 0.1) as trend_score
      FROM posts_view p
      JOIN users u ON p.user_id = u.id
      WHERE p.is_published = TRUE 
        AND p.deleted_at IS NULL
        AND p.created_at > NOW() - INTERVAL '7 days'
      ORDER BY trend_score DESC
      LIMIT 1000;
    `);

    // Create refresh function for materialized view
    await db.query(`
      CREATE OR REPLACE FUNCTION refresh_trending_posts()
      RETURNS TRIGGER AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY trending_posts;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create trigger to refresh materialized view (simplified - in production would use cron)
    await db.query(`
      CREATE TRIGGER refresh_trending_trigger
        AFTER INSERT OR UPDATE OR DELETE ON posts
        FOR EACH STATEMENT EXECUTE FUNCTION refresh_trending_posts();
    `);

    logger.info('Migration 006-shard-posts completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 006-shard-posts (DOWN)');

    // Drop trigger and function
    await db.query('DROP TRIGGER IF EXISTS refresh_trending_trigger ON posts');
    await db.query('DROP FUNCTION IF EXISTS refresh_trending_posts');

    // Drop materialized view
    await db.query('DROP MATERIALIZED VIEW IF EXISTS trending_posts');

    // Drop view
    await db.query('DROP VIEW IF EXISTS posts_view');

    // Drop additional shard tables
    for (let i = 5; i <= 8; i++) {
      await db.query(`DROP TABLE IF EXISTS posts_shard_${i}`);
    }

    // Restore original trigger function for 4 shards
    await db.query(`
      CREATE OR REPLACE FUNCTION posts_insert_trigger()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.user_id % 4 = 0 THEN
          INSERT INTO posts_shard_1 VALUES (NEW.*);
        ELSIF NEW.user_id % 4 = 1 THEN
          INSERT INTO posts_shard_2 VALUES (NEW.*);
        ELSIF NEW.user_id % 4 = 2 THEN
          INSERT INTO posts_shard_3 VALUES (NEW.*);
        ELSE
          INSERT INTO posts_shard_4 VALUES (NEW.*);
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    logger.info('Migration 006-shard-posts rolled back successfully');
  }
};

export default ShardPostsMigration;