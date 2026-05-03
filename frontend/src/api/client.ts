import axios from 'axios';

const backendURL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${backendURL}/api`,
  timeout: 10000,
});

export interface WorkItem {
  id: string;
  component_id: string;
  component_type: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
  title: string;
  signal_count: number;
  signal_ids: string[];
  alerts_sent: string[];
  created_at: string;
  updated_at: string;
  root_cause_category?: string;
  fix_applied?: string;
  prevention_steps?: string;
  incident_start?: string;
  incident_end?: string;
  mttr_minutes?: number;
  submitted_at?: string;
  rca?: {
    incident_start: string;
    incident_end: string;
    root_cause_category: string;
    fix_applied: string;
    prevention_steps: string;
    mttr_minutes: number;
    submitted_at: string;
  };
}

export interface Signal {
  id: string;
  componentId: string;
  componentType: string;
  errorCode: string;
  message: string;
  severity: string;
  timestamp: string;
}

export interface DashboardState {
  totalOpen: number;
  totalInvestigating: number;
  totalResolved: number;
  totalClosed: number;
  recentWorkItems: WorkItem[];
  lastUpdated: string;
}

export interface RCAPayload {
  incidentStart: string;
  incidentEnd: string;
  rootCauseCategory: string;
  fixApplied: string;
  preventionSteps: string;
}

export const imsApi = {
  getDashboard: () => api.get<DashboardState>('/work-items/dashboard/state'),
  getWorkItems: (params?: { status?: string; priority?: string }) =>
    api.get<{ data: WorkItem[]; total: number }>('/work-items', { params }),
  getWorkItem: (id: string) =>
    api.get<{ workItem: WorkItem; signals: Signal[] }>(`/work-items/${id}`),
  updateStatus: (id: string, status: string) =>
    api.patch(`/work-items/${id}/status`, { status }),
  submitRCA: (id: string, rca: RCAPayload) =>
    api.post(`/work-items/${id}/rca`, rca),
  ingestSignal: (signal: Omit<Signal, 'id' | 'timestamp'>) =>
    api.post('/ingest/signal', signal),
};
