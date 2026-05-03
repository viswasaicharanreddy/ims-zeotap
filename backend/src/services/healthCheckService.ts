import { pgPool } from '../config/database';
import { redis } from '../config/database';
import mongoose from 'mongoose';
import logger from '../config/logger';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    database: ComponentHealth;
    mongodb: ComponentHealth;
    redis: ComponentHealth;
    memory: ComponentHealth;
  };
  uptime: number;
  timestamp: string;
}

export interface ComponentHealth {
  status: 'up' | 'down' | 'degraded';
  responseTime: number;
  error?: string;
}

class HealthCheckService {
  private startTime = Date.now();

  async check(): Promise<HealthStatus> {
    const checks = await Promise.all([
      this.checkPostgreSQL(),
      this.checkMongoDB(),
      this.checkRedis(),
      this.checkMemory(),
    ]);

    const [database, mongodb, redis, memory] = checks;
    const allHealthy = [database, mongodb, redis, memory].every(c => c.status === 'up');
    const anyDown = [database, mongodb, redis].some(c => c.status === 'down');

    return {
      status: anyDown ? 'unhealthy' : allHealthy ? 'healthy' : 'degraded',
      checks: { database, mongodb, redis, memory },
      uptime: Date.now() - this.startTime,
      timestamp: new Date().toISOString(),
    };
  }

  private async checkPostgreSQL(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      const client = await pgPool.connect();
      await client.query('SELECT 1');
      client.release();
      return { status: 'up', responseTime: Date.now() - start };
    } catch (error) {
      logger.error('PostgreSQL health check failed', { error });
      return { 
        status: 'down', 
        responseTime: Date.now() - start,
        error: String(error),
      };
    }
  }

  private async checkMongoDB(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      if (mongoose.connection.readyState === 1) {
        return { status: 'up', responseTime: Date.now() - start };
      }
      return { 
        status: 'down', 
        responseTime: Date.now() - start,
        error: 'Not connected',
      };
    } catch (error) {
      return { 
        status: 'down', 
        responseTime: Date.now() - start,
        error: String(error),
      };
    }
  }

  private async checkRedis(): Promise<ComponentHealth> {
    const start = Date.now();
    try {
      await redis.ping();
      return { status: 'up', responseTime: Date.now() - start };
    } catch (error) {
      logger.warn('Redis health check failed', { error });
      return { 
        status: 'degraded', 
        responseTime: Date.now() - start,
        error: String(error),
      };
    }
  }

  private async checkMemory(): Promise<ComponentHealth> {
    const used = process.memoryUsage();
    const limit = 512 * 1024 * 1024; // 512MB
    const percent = (used.heapUsed / limit) * 100;

    return {
      status: percent > 90 ? 'degraded' : 'up',
      responseTime: 0,
      error: percent > 90 ? `High memory usage: ${percent.toFixed(2)}%` : undefined,
    };
  }
}

export const healthCheckService = new HealthCheckService();
