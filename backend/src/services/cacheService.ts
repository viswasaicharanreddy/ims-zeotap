import { redis } from '../config/database';
import logger from '../config/logger';

export class CacheService {
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await redis.get(key);
      if (!value) return null;
      return JSON.parse(value) as T;
    } catch (error) {
      logger.warn(`Cache get failed for key: ${key}`, { error });
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds) {
        await redis.setex(key, ttlSeconds, serialized);
      } else {
        await redis.set(key, serialized);
      }
    } catch (error) {
      logger.warn(`Cache set failed for key: ${key}`, { error });
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      logger.warn(`Cache delete failed for key: ${key}`, { error });
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.warn(`Cache delete pattern failed: ${pattern}`, { error });
    }
  }

  async clear(): Promise<void> {
    try {
      await redis.flushdb();
      logger.info('Cache cleared');
    } catch (error) {
      logger.warn('Cache clear failed', { error });
    }
  }

  // Cache-aside pattern
  async getOrSet<T>(key: string, loader: () => Promise<T>, ttlSeconds = 3600): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached) {
      logger.debug(`Cache hit for key: ${key}`);
      return cached;
    }

    logger.debug(`Cache miss for key: ${key}, loading...`);
    const value = await loader();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  // Batch operations
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const values = await redis.mget(...keys);
      return values.map(v => v ? JSON.parse(v) as T : null);
    } catch (error) {
      logger.warn(`Cache mget failed`, { error });
      return keys.map(() => null);
    }
  }

  async mset(pairs: [string, any][], ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        const pipe = redis.pipeline();
        for (const [key, value] of pairs) {
          pipe.setex(key, ttlSeconds, JSON.stringify(value));
        }
        await pipe.exec();
      } else {
        const flatPairs = pairs.flatMap(([k, v]) => [k, JSON.stringify(v)]);
        await redis.mset(...flatPairs);
      }
    } catch (error) {
      logger.warn(`Cache mset failed`, { error });
    }
  }
}

export const cacheService = new CacheService();
