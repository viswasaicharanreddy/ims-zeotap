import { Router, Request, Response } from 'express';
import { pgPool, redis } from '../config/database';
import mongoose from 'mongoose';
import { pipeline } from '../services/ingestionPipeline';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const checks = await Promise.allSettled([
    pgPool.query('SELECT 1'),
    redis.ping(),
  ]);

  const pgOk = checks[0].status === 'fulfilled';
  const redisOk = checks[1].status === 'fulfilled';
  const mongoOk = mongoose.connection.readyState === 1;

  const allOk = pgOk && mongoOk;
  const pipelineHealth = pipeline.health();

  const health = {
    status: allOk ? 'ok' : 'degraded',
    timestamp: new Date(),
    components: {
      postgres: pgOk ? 'ok' : 'error',
      mongodb: mongoOk ? 'ok' : 'error',
      redis: redisOk ? 'ok' : 'degraded',
    },
    pipeline: pipelineHealth,
    uptime: process.uptime(),
  };

  return res.status(allOk ? 200 : 503).json(health);
});

export default router;
