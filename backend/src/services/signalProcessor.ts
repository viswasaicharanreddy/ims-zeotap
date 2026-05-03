import { v4 as uuidv4 } from 'uuid';
import { Signal, ComponentType, Priority } from '../models/types';
import { SignalModel } from '../models/signal.model';
import { pgPool } from '../config/database';
import { redis } from '../config/database';
import { getAlertStrategy } from './alertStrategy';
import { UPSERT_TIMESERIES_SQL } from '../models/schema.sql';
import logger from '../config/logger';

// Debounce window: 10 seconds
const DEBOUNCE_WINDOW_MS = 10_000;

// In-memory debounce map: componentId -> { workItemId, timer, count }
interface DebounceEntry {
  workItemId: string;
  count: number;
  firstSignalTime: Date;
  timer: ReturnType<typeof setTimeout>;
}

const debounceMap = new Map<string, DebounceEntry>();

// Priority mapping based on component type
const COMPONENT_PRIORITY: Record<ComponentType, Priority> = {
  RDBMS: 'P0',
  MCP_HOST: 'P1',
  API: 'P1',
  QUEUE: 'P1',
  NOSQL: 'P2',
  CACHE: 'P2',
};

export async function processSignal(signal: Signal): Promise<string | null> {
  // 1. Persist raw signal to MongoDB (fire-and-forget with retry)
  persistSignalWithRetry(signal);

  // 2. Update timeseries aggregation
  updateTimeseries(signal);

  // 3. Debounce logic
  const existing = debounceMap.get(signal.componentId);

  if (existing) {
    existing.count++;
    // Link signal to existing work item
    linkSignalToWorkItem(signal, existing.workItemId);
    return existing.workItemId;
  }

  // Create new work item
  const workItemId = await createWorkItem(signal);
  if (!workItemId) return null;

  const entry: DebounceEntry = {
    workItemId,
    count: 1,
    firstSignalTime: signal.timestamp,
    timer: setTimeout(() => {
      debounceMap.delete(signal.componentId);
    }, DEBOUNCE_WINDOW_MS),
  };

  debounceMap.set(signal.componentId, entry);
  return workItemId;
}

async function createWorkItem(signal: Signal): Promise<string | null> {
  const id = uuidv4();
  const priority = COMPONENT_PRIORITY[signal.componentType] ?? 'P2';
  const title = `[${priority}] ${signal.componentType} failure on ${signal.componentId}`;

  const client = await pgPool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO work_items
         (id, component_id, component_type, priority, status, title, signal_ids)
       VALUES ($1, $2, $3, $4, 'OPEN', $5, ARRAY[$6])`,
      [id, signal.componentId, signal.componentType, priority, title, signal.id]
    );
    await client.query('COMMIT');

    // Fire alert via Strategy pattern
    const strategy = getAlertStrategy(signal.componentType);
    const workItem = {
      id,
      component_id: signal.componentId,
      component_type: signal.componentType,
      priority,
      status: 'OPEN' as const,
      title,
      signal_count: 1,
      signal_ids: [signal.id],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      alerts_sent: [],
    };
    await strategy.execute(workItem);

    // Invalidate dashboard cache
    await invalidateDashboardCache();

    return id;
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Failed to create work item', { err });
    return null;
  } finally {
    client.release();
  }
}

async function linkSignalToWorkItem(signal: Signal, workItemId: string): Promise<void> {
  try {
    await pgPool.query(
      `UPDATE work_items
       SET signal_count = signal_count + 1,
           signal_ids = array_append(signal_ids, $1),
           updated_at = NOW()
       WHERE id = $2`,
      [signal.id, workItemId]
    );
  } catch (err) {
    logger.warn('Failed to link signal to work item', { signalId: signal.id });
  }
}

async function persistSignalWithRetry(signal: Signal, retries = 3): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await SignalModel.create(signal);
      return;
    } catch (err) {
      if (attempt === retries) {
        logger.error('Signal persistence failed after retries', { signalId: signal.id });
      } else {
        await new Promise((r) => setTimeout(r, 100 * attempt));
      }
    }
  }
}

async function updateTimeseries(signal: Signal): Promise<void> {
  try {
    await pgPool.query(UPSERT_TIMESERIES_SQL, [signal.componentId, signal.severity]);
  } catch {
    // Non-critical, best-effort
  }
}

async function invalidateDashboardCache(): Promise<void> {
  try {
    await redis.del('dashboard:state');
  } catch {
    // Redis unavailable - fine
  }
}
