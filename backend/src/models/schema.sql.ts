export const CREATE_TABLES_SQL = `
-- Work Items table (Source of Truth - transactional)
CREATE TABLE IF NOT EXISTS work_items (
  id             VARCHAR(36) PRIMARY KEY,
  component_id   VARCHAR(100) NOT NULL,
  component_type VARCHAR(50)  NOT NULL,
  priority       VARCHAR(4)   NOT NULL CHECK (priority IN ('P0','P1','P2','P3')),
  status         VARCHAR(20)  NOT NULL DEFAULT 'OPEN'
                   CHECK (status IN ('OPEN','INVESTIGATING','RESOLVED','CLOSED')),
  title          TEXT         NOT NULL,
  signal_count   INTEGER      NOT NULL DEFAULT 1,
  signal_ids     TEXT[]       NOT NULL DEFAULT '{}',
  alerts_sent    TEXT[]       NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- RCA table (linked to work item, enforced FK)
CREATE TABLE IF NOT EXISTS rca_records (
  id                   SERIAL PRIMARY KEY,
  work_item_id         VARCHAR(36) REFERENCES work_items(id) ON DELETE CASCADE,
  incident_start       TIMESTAMPTZ NOT NULL,
  incident_end         TIMESTAMPTZ NOT NULL,
  root_cause_category  VARCHAR(50)  NOT NULL,
  fix_applied          TEXT         NOT NULL,
  prevention_steps     TEXT         NOT NULL,
  mttr_minutes         NUMERIC(10,2),
  submitted_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_rca_work_item UNIQUE(work_item_id)
);

-- Timeseries aggregations table
CREATE TABLE IF NOT EXISTS signal_timeseries (
  bucket        TIMESTAMPTZ  NOT NULL,
  component_id  VARCHAR(100) NOT NULL,
  priority      VARCHAR(4)   NOT NULL,
  signal_count  INTEGER      NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, component_id, priority)
);

CREATE INDEX IF NOT EXISTS idx_work_items_status ON work_items(status);
CREATE INDEX IF NOT EXISTS idx_work_items_component ON work_items(component_id);
CREATE INDEX IF NOT EXISTS idx_work_items_priority ON work_items(priority, status);
CREATE INDEX IF NOT EXISTS idx_timeseries_bucket ON signal_timeseries(bucket DESC);
`;

export const UPDATE_WORK_ITEM_STATUS_SQL = `
  UPDATE work_items
  SET status = $1, updated_at = NOW()
  WHERE id = $2 AND status = $3
  RETURNING *
`;

export const INSERT_RCA_SQL = `
  INSERT INTO rca_records
    (work_item_id, incident_start, incident_end, root_cause_category,
     fix_applied, prevention_steps, mttr_minutes)
  VALUES ($1, $2, $3, $4, $5, $6, $7)
  ON CONFLICT (work_item_id) DO UPDATE
    SET incident_start = EXCLUDED.incident_start,
        incident_end   = EXCLUDED.incident_end,
        root_cause_category = EXCLUDED.root_cause_category,
        fix_applied    = EXCLUDED.fix_applied,
        prevention_steps = EXCLUDED.prevention_steps,
        mttr_minutes   = EXCLUDED.mttr_minutes,
        submitted_at   = NOW()
  RETURNING *
`;

export const UPSERT_TIMESERIES_SQL = `
  INSERT INTO signal_timeseries (bucket, component_id, priority, signal_count)
  VALUES (date_trunc('minute', NOW()::timestamptz), $1, $2, 1)
  ON CONFLICT (bucket, component_id, priority)
  DO UPDATE SET signal_count = signal_timeseries.signal_count + 1
`;
