import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { initDatabases } from './config/database';
import { pipeline } from './services/ingestionPipeline';
import { initWebSocket } from './services/websocket';
import { ingestRateLimiter, apiRateLimiter } from './middleware/rateLimiter';
import ingestRouter from './routes/ingest';
import workItemsRouter from './routes/workItems';
import healthRouter from './routes/health';
import logger from './config/logger';

async function bootstrap() {
  const app = express();

  // ─── Security & Parsing ────────────────────────────────────────────────────
  app.use(helmet());
  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  }));
  app.use(express.json({ limit: '2mb' }));

  // ─── Routes ───────────────────────────────────────────────────────────────
  app.use('/health', healthRouter);
  app.use('/api/ingest', ingestRateLimiter, ingestRouter);
  app.use('/api/work-items', apiRateLimiter, workItemsRouter);

  // ─── 404 Handler ──────────────────────────────────────────────────────────
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  // ─── Error Handler ─────────────────────────────────────────────────────────
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error('Unhandled error', { err: err.message });
    res.status(500).json({ error: 'Internal server error' });
  });

  // ─── HTTP + WebSocket Server ───────────────────────────────────────────────
  const server = http.createServer(app);
  initWebSocket(server);

  // ─── DB init ──────────────────────────────────────────────────────────────
  await initDatabases();

  // ─── Start ingestion pipeline ─────────────────────────────────────────────
  pipeline.start();

  const PORT = parseInt(process.env.PORT || '4000');
  server.listen(PORT, () => {
    logger.info(`IMS Backend listening on port ${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down...');
    pipeline.stop();
    server.close(() => process.exit(0));
  });
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed', err);
  process.exit(1);
});
