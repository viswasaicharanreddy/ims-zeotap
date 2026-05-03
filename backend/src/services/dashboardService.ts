import { redis, pgPool } from '../config/database';
import { DashboardState, WorkItem } from '../models/types';
import logger from '../config/logger';

const CACHE_KEY = 'dashboard:state';
const CACHE_TTL_SECONDS = 10;

export async function getDashboardState(): Promise<DashboardState> {
  // Try Redis first (hot path)
  try {
    const cached = await redis.get(CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as DashboardState;
    }
  } catch {
    logger.warn('Redis unavailable, falling back to DB');
  }

  // Fallback to PostgreSQL
  const state = await buildDashboardFromDB();

  // Cache result
  try {
    await redis.setex(CACHE_KEY, CACHE_TTL_SECONDS, JSON.stringify(state));
  } catch {
    // non-critical
  }

  return state;
}

async function buildDashboardFromDB(): Promise<DashboardState> {
  const [countResult, itemsResult] = await Promise.all([
    pgPool.query(`
      SELECT status, COUNT(*) as count
      FROM work_items
      GROUP BY status
    `),
    pgPool.query(`
      SELECT wi.*, r.root_cause_category, r.fix_applied, r.prevention_steps,
             r.incident_start, r.incident_end, r.mttr_minutes, r.submitted_at
      FROM work_items wi
      LEFT JOIN rca_records r ON r.work_item_id = wi.id
      WHERE wi.status != 'CLOSED'
      ORDER BY
        CASE wi.priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END,
        wi.created_at DESC
      LIMIT 50
    `),
  ]);

  const counts: Record<string, number> = {};
  for (const row of countResult.rows) {
    counts[row.status] = parseInt(row.count);
  }

  return {
    totalOpen: counts['OPEN'] || 0,
    totalInvestigating: counts['INVESTIGATING'] || 0,
    totalResolved: counts['RESOLVED'] || 0,
    totalClosed: counts['CLOSED'] || 0,
    recentWorkItems: itemsResult.rows.map(rowToWorkItem),
    lastUpdated: new Date().toISOString(),
  };
}

function rowToWorkItem(row: Record<string, unknown>): WorkItem {
  return {
    id: row.id as string,
    component_id: row.component_id as string,
    component_type: row.component_type as any,
    priority: row.priority as any,
    status: row.status as any,
    title: row.title as string,
    signal_count: row.signal_count as number,
    signal_ids: (row.signal_ids || []) as string[],
    alerts_sent: (row.alerts_sent || []) as string[],
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    rca: row.root_cause_category
      ? {
          incident_start: row.incident_start as string,
          incident_end: row.incident_end as string,
          root_cause_category: row.root_cause_category as string,
          fix_applied: row.fix_applied as string,
          prevention_steps: row.prevention_steps as string,
          mttr_minutes: row.mttr_minutes as number,
          submitted_at: row.submitted_at as string,
        }
      : undefined,
  };
}
