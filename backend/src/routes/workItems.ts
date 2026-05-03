import { Router, Request, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { pgPool } from '../config/database';
import { SignalModel } from '../models/signal.model';
import { WorkItemStateMachine, calculateMTTR } from '../services/stateMachine';
import { getDashboardState } from '../services/dashboardService';
import { broadcast } from '../services/websocket';
import { redis } from '../config/database';
import { WorkItemStatus, RCA } from '../models/types';
import { INSERT_RCA_SQL } from '../models/schema.sql';
import logger from '../config/logger';

const router = Router();

// GET /work-items - list with filters
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, priority, limit = 50, offset = 0 } = req.query;
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (status) { conditions.push(`wi.status = $${idx++}`); params.push(status); }
    if (priority) { conditions.push(`wi.priority = $${idx++}`); params.push(priority); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pgPool.query(
      `SELECT wi.*, r.root_cause_category, r.fix_applied, r.prevention_steps,
              r.incident_start, r.incident_end, r.mttr_minutes, r.submitted_at
       FROM work_items wi
       LEFT JOIN rca_records r ON r.work_item_id = wi.id
       ${where}
       ORDER BY CASE wi.priority WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 ELSE 3 END,
                wi.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );
    return res.json({ data: result.rows, total: result.rowCount });
  } catch (err) {
    logger.error('Failed to list work items', { err });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /work-items/:id - detail with signals
router.get('/:id', param('id').isUUID(), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [wiResult, signalsResult] = await Promise.all([
      pgPool.query(
        `SELECT wi.*, r.root_cause_category, r.fix_applied, r.prevention_steps,
                r.incident_start, r.incident_end, r.mttr_minutes, r.submitted_at
         FROM work_items wi
         LEFT JOIN rca_records r ON r.work_item_id = wi.id
         WHERE wi.id = $1`,
        [id]
      ),
      SignalModel.find({ id: { $in: [] } }).limit(200), // placeholder; actual below
    ]);

    if (wiResult.rowCount === 0) return res.status(404).json({ error: 'Work item not found' });

    const workItem = wiResult.rows[0];
    const signals = await SignalModel.find({ id: { $in: workItem.signal_ids || [] } })
      .sort({ timestamp: -1 })
      .limit(200)
      .lean();

    return res.json({ workItem, signals });
  } catch (err) {
    logger.error('Failed to get work item', { err });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /work-items/:id/status - transition state
router.patch(
  '/:id/status',
  [param('id').isUUID(), body('status').isIn(['INVESTIGATING', 'RESOLVED', 'CLOSED'])],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const newStatus: WorkItemStatus = req.body.status;

    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Lock the row
      const lockResult = await client.query(
        'SELECT status FROM work_items WHERE id = $1 FOR UPDATE',
        [id]
      );
      if (lockResult.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Work item not found' });
      }

      const currentStatus: WorkItemStatus = lockResult.rows[0].status;
      const machine = new WorkItemStateMachine(currentStatus);

      // Fetch RCA if transitioning to CLOSED
      let rca: RCA | undefined;
      if (newStatus === 'CLOSED') {
        const rcaRow = await client.query(
          'SELECT * FROM rca_records WHERE work_item_id = $1',
          [id]
        );
        if (rcaRow.rowCount && rcaRow.rowCount > 0) {
          const r = rcaRow.rows[0];
          rca = {
            incidentStart: r.incident_start,
            incidentEnd: r.incident_end,
            rootCauseCategory: r.root_cause_category,
            fixApplied: r.fix_applied,
            preventionSteps: r.prevention_steps,
          };
        }
      }

      const result = machine.transition(newStatus, rca);
      if (!result.success) {
        await client.query('ROLLBACK');
        return res.status(422).json({ error: result.error });
      }

      await client.query(
        'UPDATE work_items SET status = $1, updated_at = NOW() WHERE id = $2',
        [newStatus, id]
      );
      await client.query('COMMIT');

      // Invalidate cache
      await redis.del('dashboard:state').catch(() => {});
      broadcast('WORK_ITEM_UPDATED', { id, status: newStatus });

      return res.json({ id, status: newStatus });
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error('State transition failed', { err });
      return res.status(500).json({ error: 'Internal server error' });
    } finally {
      client.release();
    }
  }
);

// POST /work-items/:id/rca - submit RCA
router.post(
  '/:id/rca',
  [
    param('id').isUUID(),
    body('incidentStart').isISO8601(),
    body('incidentEnd').isISO8601(),
    body('rootCauseCategory').isString().notEmpty(),
    body('fixApplied').isString().isLength({ min: 10 }),
    body('preventionSteps').isString().isLength({ min: 10 }),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { incidentStart, incidentEnd, rootCauseCategory, fixApplied, preventionSteps } = req.body;

    if (new Date(incidentEnd) <= new Date(incidentStart)) {
      return res.status(400).json({ error: 'incidentEnd must be after incidentStart' });
    }

    const mttr = calculateMTTR(new Date(incidentStart), new Date(incidentEnd));

    try {
      // Verify work item exists
      const wi = await pgPool.query('SELECT id, status FROM work_items WHERE id = $1', [id]);
      if (wi.rowCount === 0) return res.status(404).json({ error: 'Work item not found' });

      await pgPool.query(INSERT_RCA_SQL, [
        id, incidentStart, incidentEnd, rootCauseCategory, fixApplied, preventionSteps, mttr,
      ]);

      await redis.del('dashboard:state').catch(() => {});
      broadcast('RCA_SUBMITTED', { id, mttr });
      return res.status(201).json({ workItemId: id, mttr, message: 'RCA submitted' });
    } catch (err) {
      logger.error('RCA submission failed', { err });
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /work-items/dashboard/state
router.get('/dashboard/state', async (_req: Request, res: Response) => {
  try {
    const state = await getDashboardState();
    return res.json(state);
  } catch (err) {
    logger.error('Dashboard state failed', { err });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
