import { Pool } from 'pg';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { CREATE_TABLES_SQL } from '../models/schema.sql';
import logger from './logger';

// ─── PostgreSQL (Source of Truth) ────────────────────────────────────────────
export const pgPool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432'),
  user: process.env.PG_USER || 'ims',
  password: process.env.PG_PASSWORD || 'ims_secret',
  database: process.env.PG_DB || 'ims_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pgPool.on('error', (err) => {
  logger.error('PostgreSQL pool error', { err: err.message });
});

// ─── MongoDB (Audit Log / Data Lake) ─────────────────────────────────────────
export async function connectMongo(): Promise<void> {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ims_signals';
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 20,
  });
  logger.info('MongoDB connected');
}

// ─── Redis (Hot-Path Cache) ───────────────────────────────────────────────────
export const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  retryStrategy: (times) => Math.min(times * 100, 3000),
  maxRetriesPerRequest: 3,
  enableOfflineQueue: false,
  lazyConnect: true,
});

redis.on('error', (err) => {
  logger.warn('Redis error (non-fatal)', { err: err.message });
});

// ─── Bootstrap ────────────────────────────────────────────────────────────────
export async function initDatabases(): Promise<void> {
  // PostgreSQL - create tables
  const client = await pgPool.connect();
  try {
    await client.query(CREATE_TABLES_SQL);
    logger.info('PostgreSQL tables initialized');
  } finally {
    client.release();
  }

  // MongoDB
  await connectMongo();

  // Redis
  try {
    await redis.connect();
    logger.info('Redis connected');
  } catch (err) {
    logger.warn('Redis unavailable - dashboard will use DB fallback');
  }
}
