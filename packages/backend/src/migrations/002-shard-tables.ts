import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const ShardTablesMigration: Migration = {
  name: '002-shard-tables',
  up: async (db: any) => {
    logger.info('Running migration: 002-shard-tables (UP)');

    // Create posts shard table
    await db.query(`
      CREATE TABLE posts_shard_1 (
        LIKE posts INCLUDING ALL,
        CHECK (user_id % 4 = 0)
      ) INHERITS (posts);
    `);

    await db.query(`
      CREATE TABLE posts_shard_2 (
        LIKE posts INCLUDING ALL,
        CHECK (user_id % 4 = 1)
      ) INHERITS (posts);
    `);

    await db.query(`
      CREATE TABLE posts_shard_3 (
        LIKE posts INCLUDING ALL,
        CHECK (user_id % 4 = 2)
      ) INHERITS (posts);
    `);

    await db.query(`
      CREATE TABLE posts_shard_4 (
        LIKE posts INCLUDING ALL,
        CHECK (user_id % 4 = 3)
      ) INHERITS (posts);
    `);

    // Create function to route inserts to appropriate shard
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

    // Create trigger for posts table
    await db.query(`
      CREATE TRIGGER posts_insert_trigger
        BEFORE INSERT ON posts
        FOR EACH ROW EXECUTE FUNCTION posts_insert_trigger();
    `);

    // Create indexes on shard tables
    for (let i = 1; i <= 4; i++) {
      await db.query(`
        CREATE INDEX idx_posts_shard_${i}_user_id ON posts_shard_${i}(user_id);
        CREATE INDEX idx_posts_shard_${i}_created_at ON posts_shard_${i}(created_at);
      `);
    }

    logger.info('Migration 002-shard-tables completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 002-shard-tables (DOWN)');

    // Drop trigger and function
    await db.query('DROP TRIGGER IF EXISTS posts_insert_trigger ON posts');
    await db.query('DROP FUNCTION IF EXISTS posts_insert_trigger');

    // Drop shard tables
    for (let i = 1; i <= 4; i++) {
      await db.query(`DROP TABLE IF EXISTS posts_shard_${i}`);
    }

    logger.info('Migration 002-shard-tables rolled back successfully');
  }
};

export default ShardTablesMigration;