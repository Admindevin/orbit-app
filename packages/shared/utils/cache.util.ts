interface CacheItem {
  value: any;
  expiry: number;
  createdAt: number;
  accessedAt: number;
  accessCount: number;
  tags?: string[];
}

interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  hitRate: number;
  averageAccessTime: number;
  evictions: number;
}

interface CacheOptions {
  defaultTTL?: number;
  maxSize?: number;
  checkPeriod?: number;
  enableStatistics?: boolean;
}

export class CacheUtil {
  private static cache: Map<string, CacheItem> = new Map();
  private static defaultTTL: number = 5 * 60 * 1000; // 5 minutes default
  private static maxSize: number = 1000; // Maximum number of items
  private static checkPeriod: number = 60 * 1000; // 1 minute
  private static enableStatistics: boolean = true;
  
  private static stats: CacheStats = {
    size: 0,
    hits: 0,
    misses: 0,
    hitRate: 0,
    averageAccessTime: 0,
    evictions: 0
  };
  
  private static cleanupInterval: NodeJS.Timeout | null = null;

  // Initialize cache with custom options
  static init(options: CacheOptions = {}): void {
    this.defaultTTL = options.defaultTTL || this.defaultTTL;
    this.maxSize = options.maxSize || this.maxSize;
    this.checkPeriod = options.checkPeriod || this.checkPeriod;
    this.enableStatistics = options.enableStatistics !== false;
    
    this.startCleanup();
  }

  // Set cache with optional TTL (in milliseconds) and tags
  static set(
    key: string, 
    value: any, 
    ttl: number = this.defaultTTL,
    tags: string[] = []
  ): void {
    const now = Date.now();
    const expiry = ttl > 0 ? now + ttl : 0;

    // Check if we need to evict items due to size limit
    if (this.cache.size >= this.maxSize) {
      this.evictLRU();
    }

    this.cache.set(key, {
      value,
      expiry,
      createdAt: now,
      accessedAt: now,
      accessCount: 0,
      tags
    });

    this.updateStats();
  }

  // Get cached value and update access statistics
  static get<T = any>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      if (this.enableStatistics) this.stats.misses++;
      return null;
    }

    // Check if item has expired
    if (item.expiry > 0 && Date.now() > item.expiry) {
      this.delete(key);
      if (this.enableStatistics) this.stats.misses++;
      return null;
    }

    // Update access statistics
    item.accessedAt = Date.now();
    item.accessCount++;

    if (this.enableStatistics) this.stats.hits++;

    return item.value as T;
  }

  // Get cached value without updating access statistics
  static peek<T = any>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    if (item.expiry > 0 && Date.now() > item.expiry) {
      this.delete(key);
      return null;
    }

    return item.value as T;
  }

  // Check if key exists and is valid
  static has(key: string): boolean {
    const item = this.cache.get(key);
    
    if (!item) {
      return false;
    }

    if (item.expiry > 0 && Date.now() > item.expiry) {
      this.delete(key);
      return false;
    }

    return true;
  }

  // Delete cache item
  static delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.updateStats();
    }
    return deleted;
  }

  // Clear all cache
  static clear(): void {
    this.cache.clear();
    this.stats = {
      size: 0,
      hits: 0,
      misses: 0,
      hitRate: 0,
      averageAccessTime: 0,
      evictions: 0
    };
  }

  // Get all cache keys
  static keys(): string[] {
    return Array.from(this.cache.keys());
  }

  // Get cache statistics
  static getStats(): CacheStats {
    const hitRate = this.stats.hits + this.stats.misses > 0 
      ? (this.stats.hits / (this.stats.hits + this.stats.misses)) * 100 
      : 0;
    
    return {
      ...this.stats,
      hitRate: parseFloat(hitRate.toFixed(2)),
      size: this.cache.size
    };
  }

  // Reset cache statistics
  static resetStats(): void {
    this.stats = {
      size: this.cache.size,
      hits: 0,
      misses: 0,
      hitRate: 0,
      averageAccessTime: 0,
      evictions: 0
    };
  }

  // Clean up expired items
  static cleanup(): number {
    const now = Date.now();
    let deletedCount = 0;

    this.cache.forEach((item, key) => {
      if (item.expiry > 0 && now > item.expiry) {
        this.delete(key);
        deletedCount++;
      }
    });

    return deletedCount;
  }

  // Set multiple items at once
  static setMultiple(items: Array<{ key: string; value: any; ttl?: number; tags?: string[] }>): void {
    items.forEach(({ key, value, ttl, tags }) => {
      this.set(key, value, ttl, tags);
    });
  }

  // Get multiple items at once
  static getMultiple<T = any>(keys: string[]): Record<string, T | null> {
    const result: Record<string, T | null> = {};
    
    keys.forEach(key => {
      result[key] = this.get<T>(key);
    });

    return result;
  }

  // Cache with async function (memoization)
  static async memoize<T>(
    key: string, 
    asyncFn: () => Promise<T>, 
    ttl: number = this.defaultTTL,
    tags: string[] = []
  ): Promise<T> {
    const cached = this.get<T>(key);
    
    if (cached !== null) {
      return cached;
    }

    const result = await asyncFn();
    this.set(key, result, ttl, tags);
    
    return result;
  }

  // Invalidate cache by tags
  static invalidateByTags(tags: string[]): number {
    let deletedCount = 0;

    this.cache.forEach((item, key) => {
      if (item.tags && item.tags.some(tag => tags.includes(tag))) {
        this.delete(key);
        deletedCount++;
      }
    });

    return deletedCount;
  }

  // Get items by tags
  static getByTags<T = any>(tags: string[]): Record<string, T> {
    const result: Record<string, T> = {};

    this.cache.forEach((item, key) => {
      if (item.tags && item.tags.some(tag => tags.includes(tag))) {
        result[key] = item.value;
      }
    });

    return result;
  }

  // Update TTL for a key (refresh or shorten)
  static touch(key: string, ttl: number = this.defaultTTL): boolean {
    const item = this.cache.get(key);
    
    if (!item) {
      return false;
    }

    if (item.expiry > 0) {
      item.expiry = Date.now() + ttl;
    }

    return true;
  }

  // Get cache item with metadata
  static getWithMetadata<T = any>(key: string): { value: T; metadata: Omit<CacheItem, 'value'> } | null {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    if (item.expiry > 0 && Date.now() > item.expiry) {
      this.delete(key);
      return null;
    }

    const { value, ...metadata } = item;
    return { value, metadata };
  }

  // Export cache data for persistence
  static export(): Record<string, CacheItem> {
    return Object.fromEntries(this.cache.entries());
  }

  // Import cache data from persistence
  static import(data: Record<string, CacheItem>): void {
    this.cache = new Map(Object.entries(data));
    this.updateStats();
  }

  // Private methods
  private static updateStats(): void {
    this.stats.size = this.cache.size;
  }

  private static evictLRU(): void {
    if (this.cache.size === 0) return;

    let lruKey: string | null = null;
    let oldestAccess = Date.now();

    this.cache.forEach((item, key) => {
      if (item.accessedAt < oldestAccess) {
        oldestAccess = item.accessedAt;
        lruKey = key;
      }
    });

    if (lruKey) {
      this.delete(lruKey);
      this.stats.evictions++;
    }
  }

  private static startCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.checkPeriod);
  }

  // Stop cleanup interval (call when shutting down)
  static stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

// Initialize cache with default options
CacheUtil.init();

export default CacheUtil;