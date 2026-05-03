import { WorkItemStatus, VALID_TRANSITIONS, RCA } from '../models/types';

export class WorkItemStateMachine {
  private _status: WorkItemStatus;

  constructor(initialStatus: WorkItemStatus = 'OPEN') {
    this._status = initialStatus;
  }

  get status(): WorkItemStatus {
    return this._status;
  }

  canTransition(to: WorkItemStatus): boolean {
    return VALID_TRANSITIONS[this._status].includes(to);
  }

  transition(to: WorkItemStatus, rca?: RCA): { success: boolean; error?: string } {
    if (!this.canTransition(to)) {
      return {
        success: false,
        error: `Invalid transition: ${this._status} → ${to}. Allowed: ${VALID_TRANSITIONS[this._status].join(', ') || 'none'}`,
      };
    }

    if (to === 'CLOSED') {
      const rcaError = this.validateRCA(rca);
      if (rcaError) {
        return { success: false, error: rcaError };
      }
    }

    this._status = to;
    return { success: true };
  }

  private validateRCA(rca?: RCA): string | null {
    if (!rca) return 'RCA is required to close a work item';
    if (!rca.incidentStart) return 'RCA incidentStart is required';
    if (!rca.incidentEnd) return 'RCA incidentEnd is required';
    if (new Date(rca.incidentEnd) <= new Date(rca.incidentStart)) {
      return 'RCA incidentEnd must be after incidentStart';
    }
    if (!rca.rootCauseCategory) return 'RCA rootCauseCategory is required';
    if (!rca.fixApplied || rca.fixApplied.trim().length < 10) {
      return 'RCA fixApplied must be at least 10 characters';
    }
    if (!rca.preventionSteps || rca.preventionSteps.trim().length < 10) {
      return 'RCA preventionSteps must be at least 10 characters';
    }
    return null;
  }
}

// Calculate MTTR in minutes
export function calculateMTTR(start: Date, end: Date): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
}
