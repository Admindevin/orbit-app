import { PoolConfig } from 'pg';

export interface ShardConfig {
  shardId: number;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface ShardingConfig {
  shards: ShardConfig[];
  shardKey: string;
  shardCount: number;
}

export const getShardingConfig = (): ShardingConfig => {
  const shardCount = parseInt(process.env.DB_SHARD_COUNT || '4');
  const shards: ShardConfig[] = [];

  for (let i = 0; i < shardCount; i++) {
    shards.push({
      shardId: i,
      host: process.env[`DB_SHARD_${i}_HOST`] || process.env.DB_HOST || 'localhost',
      port: parseInt(process.env[`DB_SHARD_${i}_PORT`] || process.env.DB_PORT || '5432'),
      database: process.env[`DB_SHARD_${i}_NAME`] || `orbit_db_shard_${i}`,
      user: process.env[`DB_SHARD_${i}_USER`] || process.env.DB_USER || 'orbit_user',
      password: process.env[`DB_SHARD_${i}_PASSWORD`] || process.env.DB_PASSWORD || 'password',
    });
  }

  return {
    shards,
    shardKey: process.env.DB_SHARD_KEY || 'user_id',
    shardCount,
  };
};

export const getShardConnection = (shardId: number): PoolConfig => {
  const config = getShardingConfig();
  const shard = config.shards.find(s => s.shardId === shardId);
  
  if (!shard) {
    throw new Error(`Shard ${shardId} not found`);
  }

  return {
    host: shard.host,
    port: shard.port,
    database: shard.database,
    user: shard.user,
    password: shard.password,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  };
};