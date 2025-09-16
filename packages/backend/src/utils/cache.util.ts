import { Redis } from 'ioredis';
import { getEnvironment } from '../config/env';

const env = getEnvironment();

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

export class CacheUtil {
  private readonly redis: Redis;
  private readonly defaultTTL: number;
  private readonly keyPrefix: string;

  constructor(redisClient: Redis, options: CacheOptions = {}) {
    this.redis = redisClient;
    this.defaultTTL = options.ttl || 3600; // 1 hour default
    this.keyPrefix = options.prefix || 'orbit:cache:';
  }

  /**
   * Generate cache key with prefix
   */
  private generateKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }

  /**
   * Set cache value
   */
  async set<T>(
    key: string,
    value: T,
    ttl: number = this.defaultTTL
  ): Promise<void> {
    const cacheKey = this.generateKey(key);
    const serializedValue = JSON.stringify(value);

    if (ttl > 0) {
      await this.redis.setex(cacheKey, ttl, serializedValue);
    } else {
      await this.redis.set(cacheKey, serializedValue);
    }
  }

  /**
   * Get cache value
   */
  async get<T>(key: string): Promise<T | null> {
    const cacheKey = this.generateKey(key);
    const cachedValue = await this.redis.get(cacheKey);

    if (!cachedValue) {
      return null;
    }

    try {
      return JSON.parse(cachedValue) as T;
    } catch {
      return null;
    }
  }

  /**
   * Get cache value or set if not exists
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl: number = this.defaultTTL
  ): Promise<T> {
    const cachedValue = await this.get<T>(key);

    if (cachedValue !== null) {
      return cachedValue;
    }

    const value = await factory();
    await this.set(key, value, ttl);

    return value;
  }

  /**
   * Delete cache key
   */
  async delete(key: string): Promise<void> {
    const cacheKey = this.generateKey(key);
    await this.redis.del(cacheKey);
  }

  /**
   * Delete multiple cache keys
   */
  async deleteMultiple(keys: string[]): Promise<void> {
    const cacheKeys = keys.map(key => this.generateKey(key));
    await this.redis.del(...cacheKeys);
  }

  /**
   * Delete keys by pattern
   */
  async deleteByPattern(pattern: string): Promise<void> {
    const keys = await this.redis.keys(this.generateKey(pattern));
    
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    const cacheKey = this.generateKey(key);
    const result = await this.redis.exists(cacheKey);
    return result === 1;
  }

  /**
   * Get time to live for key
   */
  async ttl(key: string): Promise<number> {
    const cacheKey = this.generateKey(key);
    return await this.redis.ttl(cacheKey);
  }

  /**
   * Set expiration for key
   */
  async expire(key: string, ttl: number): Promise<void> {
    const cacheKey = this.generateKey(key);
    await this.redis.expire(cacheKey, ttl);
  }

  /**
   * Increment counter
   */
  async incr(key: string, by: number = 1): Promise<number> {
    const cacheKey = this.generateKey(key);
    return await this.redis.incrby(cacheKey, by);
  }

  /**
   * Decrement counter
   */
  async decr(key: string, by: number = 1): Promise<number> {
    const cacheKey = this.generateKey(key);
    return await this.redis.decrby(cacheKey, by);
  }

  /**
   * Get multiple values
   */
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    const cacheKeys = keys.map(key => this.generateKey(key));
    const values = await this.redis.mget(...cacheKeys);

    return values.map(value => {
      if (!value) return null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return null;
      }
    });
  }

  /**
   * Set multiple values
   */
  async mset(
    items: Array<{ key: string; value: any; ttl?: number }>
  ): Promise<void> {
    const pipeline = this.redis.pipeline();

    for (const item of items) {
      const cacheKey = this.generateKey(item.key);
      const serializedValue = JSON.stringify(item.value);

      if (item.ttl && item.ttl > 0) {
        pipeline.setex(cacheKey, item.ttl, serializedValue);
      } else {
        pipeline.set(cacheKey, serializedValue);
      }
    }

    await pipeline.exec();
  }

  /**
   * Get all keys matching pattern
   */
  async keys(pattern: string = '*'): Promise<string[]> {
    const fullPattern = this.generateKey(pattern);
    return await this.redis.keys(fullPattern);
  }

  /**
   * Clear all cache
   */
  async clear(): Promise<void> {
    const keys = await this.redis.keys(`${this.keyPrefix}*`);
    
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalKeys: number;
    memoryUsage: number;
    hitRate: number;
  }> {
    const [totalKeys, memoryInfo] = await Promise.all([
      this.redis.dbsize(),
      this.redis.info('memory')
    ]);

    // Parse memory usage from info output
    const memoryUsageMatch = memoryInfo.match(/used_memory:(\d+)/);
    const memoryUsage = memoryUsageMatch ? parseInt(memoryUsageMatch[1]) : 0;

    // Simple hit rate calculation (this would need tracking)
    const hitRate = 0; // Implement hit rate tracking if needed

    return {
      totalKeys,
      memoryUsage,
      hitRate
    };
  }

  /**
   * Cache with tags
   */
  async withTags(tags: string[]): Promise<{
    set: <T>(key: string, value: T, ttl?: number) => Promise<void>;
    get: <T>(key: string) => Promise<T | null>;
    delete: (key: string) => Promise<void>;
    clearTags: () => Promise<void>;
  }> {
    const tagPrefix = tags.map(tag => `tag:${tag}`).join(':');
    const taggedKeyPrefix = `${this.keyPrefix}${tagPrefix}:`;

    return {
      set: async <T>(key: string, value: T, ttl?: number): Promise<void> => {
        const fullKey = `${taggedKeyPrefix}${key}`;
        await this.set(fullKey, value, ttl);

        // Store key reference in each tag
        for (const tag of tags) {
          const tagKey = `${this.keyPrefix}tag:${tag}`;
          await this.redis.sadd(tagKey, fullKey);
          await this.redis.expire(tagKey, ttl || this.defaultTTL);
        }
      },

      get: async <T>(key: string): Promise<T | null> => {
        const fullKey = `${taggedKeyPrefix}${key}`;
        return await this.get<T>(fullKey);
      },

      delete: async (key: string): Promise<void> => {
        const fullKey = `${taggedKeyPrefix}${key}`;
        await this.redis.del(fullKey);
      },

      clearTags: async (): Promise<void> => {
        for (const tag of tags) {
          const tagKey = `${this.keyPrefix}tag:${tag}`;
          const taggedKeys = await this.redis.smembers(tagKey);
          
          if (taggedKeys.length > 0) {
            await this.redis.del(...taggedKeys);
            await this.redis.del(tagKey);
          }
        }
      }
    };
  }
}

// Default export for convenience
export default CacheUtil;