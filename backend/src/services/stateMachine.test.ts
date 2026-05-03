import { WorkItemStateMachine, calculateMTTR } from '../services/stateMachine';
import { RCA } from '../models/types';

const validRCA: RCA = {
  incidentStart: new Date('2024-01-01T10:00:00Z'),
  incidentEnd: new Date('2024-01-01T11:30:00Z'),
  rootCauseCategory: 'HARDWARE_FAILURE',
  fixApplied: 'Replaced failed disk array in RDBMS cluster node-02',
  preventionSteps: 'Added disk health monitoring and automated failover with 15-min SLA',
};

describe('WorkItemStateMachine', () => {
  it('starts in OPEN state', () => {
    const sm = new WorkItemStateMachine();
    expect(sm.status).toBe('OPEN');
  });

  it('allows OPEN → INVESTIGATING', () => {
    const sm = new WorkItemStateMachine();
    const result = sm.transition('INVESTIGATING');
    expect(result.success).toBe(true);
    expect(sm.status).toBe('INVESTIGATING');
  });

  it('rejects OPEN → RESOLVED (invalid skip)', () => {
    const sm = new WorkItemStateMachine();
    const result = sm.transition('RESOLVED');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Invalid transition');
  });

  it('rejects OPEN → CLOSED (must follow lifecycle)', () => {
    const sm = new WorkItemStateMachine();
    expect(sm.transition('CLOSED').success).toBe(false);
  });

  it('follows full lifecycle OPEN → INVESTIGATING → RESOLVED → CLOSED', () => {
    const sm = new WorkItemStateMachine();
    expect(sm.transition('INVESTIGATING').success).toBe(true);
    expect(sm.transition('RESOLVED').success).toBe(true);
    const result = sm.transition('CLOSED', validRCA);
    expect(result.success).toBe(true);
    expect(sm.status).toBe('CLOSED');
  });

  it('rejects CLOSED → OPEN (no re-open)', () => {
    const sm = new WorkItemStateMachine('CLOSED');
    expect(sm.transition('OPEN').success).toBe(false);
  });
});

describe('RCA Validation', () => {
  it('rejects CLOSED without RCA', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const result = sm.transition('CLOSED');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/RCA is required/i);
  });

  it('rejects RCA with end before start', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const badRCA: RCA = { ...validRCA, incidentEnd: new Date('2024-01-01T09:00:00Z') };
    const result = sm.transition('CLOSED', badRCA);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/incidentEnd must be after/i);
  });

  it('rejects RCA with short fixApplied', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const badRCA: RCA = { ...validRCA, fixApplied: 'short' };
    const result = sm.transition('CLOSED', badRCA);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/fixApplied/i);
  });

  it('rejects RCA with short preventionSteps', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const badRCA: RCA = { ...validRCA, preventionSteps: 'too short' };
    const result = sm.transition('CLOSED', badRCA);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/preventionSteps/i);
  });

  it('rejects RCA with missing rootCauseCategory', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const badRCA = { ...validRCA, rootCauseCategory: '' } as unknown as RCA;
    const result = sm.transition('CLOSED', badRCA);
    expect(result.success).toBe(false);
  });

  it('accepts valid complete RCA', () => {
    const sm = new WorkItemStateMachine('RESOLVED');
    const result = sm.transition('CLOSED', validRCA);
    expect(result.success).toBe(true);
  });
});

describe('MTTR Calculation', () => {
  it('calculates MTTR in minutes correctly', () => {
    const start = new Date('2024-01-01T10:00:00Z');
    const end = new Date('2024-01-01T11:30:00Z');
    expect(calculateMTTR(start, end)).toBe(90);
  });

  it('handles same-minute incidents', () => {
    const start = new Date('2024-01-01T10:00:30Z');
    const end = new Date('2024-01-01T10:00:59Z');
    expect(calculateMTTR(start, end)).toBe(0);
  });
});
