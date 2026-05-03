import { Priority, ComponentType, WorkItem } from '../models/types';
import logger from '../config/logger';

// ─── Strategy Interface ───────────────────────────────────────────────────────
export interface AlertStrategy {
  readonly name: string;
  readonly priority: Priority;
  execute(workItem: WorkItem): Promise<void>;
}

// ─── Concrete Strategies ──────────────────────────────────────────────────────
export class RDBMSAlertStrategy implements AlertStrategy {
  readonly name = 'RDBMS_CRITICAL';
  readonly priority: Priority = 'P0';

  async execute(workItem: WorkItem): Promise<void> {
    logger.warn(`[ALERT P0] 🔴 RDBMS CRITICAL - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
      status: workItem.status,
      signalCount: workItem.signal_count,
    });
    // In production: PagerDuty / OpsGenie call would go here
  }
}

export class APIAlertStrategy implements AlertStrategy {
  readonly name = 'API_HIGH';
  readonly priority: Priority = 'P1';

  async execute(workItem: WorkItem): Promise<void> {
    logger.warn(`[ALERT P1] 🟠 API HIGH - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
    });
  }
}

export class QueueAlertStrategy implements AlertStrategy {
  readonly name = 'QUEUE_MEDIUM';
  readonly priority: Priority = 'P1';

  async execute(workItem: WorkItem): Promise<void> {
    logger.warn(`[ALERT P1] 🟠 QUEUE MEDIUM - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
    });
  }
}

export class CacheAlertStrategy implements AlertStrategy {
  readonly name = 'CACHE_LOW';
  readonly priority: Priority = 'P2';

  async execute(workItem: WorkItem): Promise<void> {
    logger.info(`[ALERT P2] 🟡 CACHE - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
    });
  }
}

export class NoSQLAlertStrategy implements AlertStrategy {
  readonly name = 'NOSQL_MEDIUM';
  readonly priority: Priority = 'P2';

  async execute(workItem: WorkItem): Promise<void> {
    logger.info(`[ALERT P2] 🟡 NOSQL - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
    });
  }
}

export class MCPAlertStrategy implements AlertStrategy {
  readonly name = 'MCP_HIGH';
  readonly priority: Priority = 'P1';

  async execute(workItem: WorkItem): Promise<void> {
    logger.warn(`[ALERT P1] 🟠 MCP HOST - WorkItem ${workItem.id}`, {
      component: workItem.component_id,
    });
  }
}

// ─── Strategy Factory ─────────────────────────────────────────────────────────
const strategyMap: Record<ComponentType, AlertStrategy> = {
  RDBMS: new RDBMSAlertStrategy(),
  API: new APIAlertStrategy(),
  QUEUE: new QueueAlertStrategy(),
  CACHE: new CacheAlertStrategy(),
  NOSQL: new NoSQLAlertStrategy(),
  MCP_HOST: new MCPAlertStrategy(),
};

export function getAlertStrategy(componentType: ComponentType): AlertStrategy {
  return strategyMap[componentType] ?? new APIAlertStrategy();
}
