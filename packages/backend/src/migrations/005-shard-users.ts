import { Migration } from '../migration.interface';
import { logger } from '../../logger/logger';

export const ShardUsersMigration: Migration = {
  name: '005-shard-users',
  up: async (db: any) => {
    logger.info('Running migration: 005-shard-users (UP)');

    // Create users shard tables
    await db.query(`
      CREATE TABLE users_shard_1 (
        LIKE users INCLUDING ALL,
        CHECK (id % 4 = 0)
      ) INHERITS (users);
    `);

    await db.query(`
      CREATE TABLE users_shard_2 (
        LIKE users INCLUDING ALL,
        CHECK (id % 4 = 1)
      ) INHERITS (users);
    `);

    await db.query(`
      CREATE TABLE users_shard_3 (
        LIKE users INCLUDING ALL,
        CHECK (id % 4 = 2)
      ) INHERITS (users);
    `);

    await db.query(`
      CREATE TABLE users_shard_4 (
        LIKE users INCLUDING ALL,
        CHECK (id % 4 = 3)
      ) INHERITS (users);
    `);

    // Create function to route inserts to appropriate shard
    await db.query(`
      CREATE OR REPLACE FUNCTION users_insert_trigger()
      RETURNS TRIGGER AS $$
      DECLARE
        user_hash INT;
      BEGIN
        -- Convert UUID to integer for consistent hashing
        user_hash := abs(('x' || substr(NEW.id, 1, 8))::bit(32)::int);
        
        IF user_hash % 4 = 0 THEN
          INSERT INTO users_shard_1 VALUES (NEW.*);
        ELSIF user_hash % 4 = 1 THEN
          INSERT INTO users_shard_2 VALUES (NEW.*);
        ELSIF user_hash % 4 = 2 THEN
          INSERT INTO users_shard_3 VALUES (NEW.*);
        ELSE
          INSERT INTO users_shard_4 VALUES (NEW.*);
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create trigger for users table
    await db.query(`
      CREATE TRIGGER users_insert_trigger
        BEFORE INSERT ON users
        FOR EACH ROW EXECUTE FUNCTION users_insert_trigger();
    `);

    // Create indexes on shard tables
    for (let i = 1; i <= 4; i++) {
      await db.query(`
        CREATE INDEX idx_users_shard_${i}_email ON users_shard_${i}(email);
        CREATE INDEX idx_users_shard_${i}_username ON users_shard_${i}(username);
        CREATE INDEX idx_users_shard_${i}_created_at ON users_shard_${i}(created_at);
      `);
    }

    // Create view for querying across all shards
    await db.query(`
      CREATE OR REPLACE VIEW users_view AS
        SELECT * FROM users_shard_1
        UNION ALL
        SELECT * FROM users_shard_2
        UNION ALL
        SELECT * FROM users_shard_3
        UNION ALL
        SELECT * FROM users_shard_4;
    `);

    logger.info('Migration 005-shard-users completed successfully');
  },

  down: async (db: any) => {
    logger.info('Running migration: 005-shard-users (DOWN)');

    // Drop view
    await db.query('DROP VIEW IF EXISTS users_view');

    // Drop trigger and function
    await db.query('DROP TRIGGER IF EXISTS users_insert_trigger ON users');
    await db.query('DROP FUNCTION IF EXISTS users_insert_trigger');

    // Drop shard tables
    for (let i = 1; i <= 4; i++) {
      await db.query(`DROP TABLE IF EXISTS users_shard_${i}`);
    }

    logger.info('Migration 005-shard-users rolled back successfully');
  }
};

export default ShardUsersMigration;