import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { pipeline } from '../services/ingestionPipeline';
import { broadcast } from '../services/websocket';
import { Signal, ComponentType, Priority } from '../models/types';

const router = Router();

const COMPONENT_TYPES: ComponentType[] = ['RDBMS', 'NOSQL', 'CACHE', 'API', 'QUEUE', 'MCP_HOST'];
const PRIORITIES: Priority[] = ['P0', 'P1', 'P2', 'P3'];

const validateSignal = [
  body('componentId').isString().notEmpty().trim(),
  body('componentType').isIn(COMPONENT_TYPES),
  body('errorCode').isString().notEmpty(),
  body('message').isString().notEmpty(),
  body('severity').isIn(PRIORITIES),
];

// Single signal ingestion
router.post('/signal', validateSignal, (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const signal: Signal = {
    id: uuidv4(),
    ...req.body,
    timestamp: new Date(),
  };

  const accepted = pipeline.ingest(signal);
  if (!accepted) {
    return res.status(429).json({
      error: 'Buffer full - backpressure applied. Retry with exponential backoff.',
      bufferFull: true,
    });
  }

  broadcast('SIGNAL_RECEIVED', { componentId: signal.componentId, severity: signal.severity });
  return res.status(202).json({ id: signal.id, queued: true });
});

// Bulk signal ingestion (up to 500 at once)
router.post('/signals/bulk', (req: Request, res: Response) => {
  const signals: Omit<Signal, 'id' | 'timestamp'>[] = req.body;
  if (!Array.isArray(signals) || signals.length === 0) {
    return res.status(400).json({ error: 'Expected non-empty array of signals' });
  }
  if (signals.length > 500) {
    return res.status(400).json({ error: 'Max 500 signals per bulk request' });
  }

  let accepted = 0;
  let dropped = 0;

  for (const s of signals) {
    const signal: Signal = { id: uuidv4(), ...s, timestamp: new Date() };
    pipeline.ingest(signal) ? accepted++ : dropped++;
  }

  return res.status(202).json({ accepted, dropped });
});

export default router;
