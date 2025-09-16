export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  keyPrefix?: string;
}

export const getRedisConfig = (): RedisConfig => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'),
  keyPrefix: process.env.REDIS_KEY_PREFIX || 'orbit:',
});

export const createRedisConnectionString = (): string => {
  const config = getRedisConfig();
  if (config.password) {
    return `redis://:${config.password}@${config.host}:${config.port}/${config.db || 0}`;
  }
  return `redis://${config.host}:${config.port}/${config.db || 0}`;
};