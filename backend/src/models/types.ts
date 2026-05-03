export type WorkItemStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
export type Priority = 'P0' | 'P1' | 'P2' | 'P3';
export type ComponentType =
  | 'RDBMS'
  | 'NOSQL'
  | 'CACHE'
  | 'API'
  | 'QUEUE'
  | 'MCP_HOST';

export type RootCauseCategory =
  | 'HARDWARE_FAILURE'
  | 'SOFTWARE_BUG'
  | 'NETWORK_ISSUE'
  | 'CAPACITY_LIMIT'
  | 'CONFIGURATION_ERROR'
  | 'HUMAN_ERROR'
  | 'THIRD_PARTY'
  | 'UNKNOWN';

export interface Signal {
  id: string;
  componentId: string;
  componentType: ComponentType;
  errorCode: string;
  message: string;
  severity: Priority;
  timestamp: Date;
  workItemId?: string;
  metadata?: Record<string, unknown>;
}

export interface RCA {
  incidentStart: Date;
  incidentEnd: Date;
  rootCauseCategory: RootCauseCategory;
  fixApplied: string;
  preventionSteps: string;
  submittedAt?: Date;
  mttr?: number; // minutes
}

export interface WorkItem {
  id: string;
  component_id: string;
  component_type: ComponentType;
  priority: Priority;
  status: WorkItemStatus;
  title: string;
  signal_count: number;
  signal_ids: string[];
  created_at: string;
  updated_at: string;
  rca?: {
    incident_start: string;
    incident_end: string;
    root_cause_category: string;
    fix_applied: string;
    prevention_steps: string;
    mttr_minutes: number;
    submitted_at: string;
  };
  alerts_sent: string[];
}

export interface DashboardState {
  totalOpen: number;
  totalInvestigating: number;
  totalResolved: number;
  totalClosed: number;
  recentWorkItems: WorkItem[];
  lastUpdated: string;
}

export type StateTransition = {
  from: WorkItemStatus;
  to: WorkItemStatus;
  allowed: boolean;
};

export const VALID_TRANSITIONS: Record<WorkItemStatus, WorkItemStatus[]> = {
  OPEN: ['INVESTIGATING'],
  INVESTIGATING: ['RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
};
