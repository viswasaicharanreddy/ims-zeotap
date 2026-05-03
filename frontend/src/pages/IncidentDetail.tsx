import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import { imsApi, WorkItem, Signal, RCAPayload } from '../api/client';
import { PriorityBadge, StatusBadge, ComponentBadge } from '../components/Badges';

const STATUS_TRANSITIONS: Record<string, string> = {
  OPEN: 'INVESTIGATING',
  INVESTIGATING: 'RESOLVED',
  RESOLVED: 'CLOSED',
};

const ROOT_CAUSE_OPTIONS = [
  'HARDWARE_FAILURE', 'SOFTWARE_BUG', 'NETWORK_ISSUE',
  'CAPACITY_LIMIT', 'CONFIGURATION_ERROR', 'HUMAN_ERROR',
  'THIRD_PARTY', 'UNKNOWN',
];

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workItem, setWorkItem] = useState<WorkItem | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'signals' | 'rca'>('signals');

  const [rca, setRca] = useState<RCAPayload>({
    incidentStart: '',
    incidentEnd: '',
    rootCauseCategory: 'SOFTWARE_BUG',
    fixApplied: '',
    preventionSteps: '',
  });
  const [rcaSubmitting, setRcaSubmitting] = useState(false);
  const [rcaSuccess, setRcaSuccess] = useState('');
  const [rcaError, setRcaError] = useState('');

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    try {
      const { data } = await imsApi.getWorkItem(id);
      setWorkItem(data.workItem);
      setSignals(data.signals);
      // Pre-fill RCA if exists
      if (data.workItem.incident_start) {
        setRca(prev => ({
          ...prev,
          incidentStart: data.workItem.incident_start
            ? format(new Date(data.workItem.incident_start), "yyyy-MM-dd'T'HH:mm")
            : '',
          incidentEnd: data.workItem.incident_end
            ? format(new Date(data.workItem.incident_end), "yyyy-MM-dd'T'HH:mm")
            : '',
          rootCauseCategory: data.workItem.root_cause_category || 'SOFTWARE_BUG',
          fixApplied: data.workItem.fix_applied || '',
          preventionSteps: data.workItem.prevention_steps || '',
        }));
      }
    } catch {
      setError('Failed to load incident');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const handleTransition = async () => {
    if (!workItem || !id) return;
    const next = STATUS_TRANSITIONS[workItem.status];
    if (!next) return;
    setTransitioning(true);
    setError('');
    try {
      await imsApi.updateStatus(id, next);
      await fetchDetail();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Transition failed');
    } finally {
      setTransitioning(false);
    }
  };

  const handleRCASubmit = async () => {
    if (!id) return;
    setRcaSubmitting(true);
    setRcaError('');
    setRcaSuccess('');
    try {
      await imsApi.submitRCA(id, rca);
      setRcaSuccess('RCA submitted successfully!');
      await fetchDetail();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setRcaError(msg || 'RCA submission failed');
    } finally {
      setRcaSubmitting(false);
    }
  };

  if (loading) return <div style={{ padding: 60, textAlign: 'center' }}><div className="spinner" /></div>;
  if (!workItem) return <div style={{ padding: 24, color: 'var(--p0)' }}>{error || 'Not found'}</div>;

  const nextStatus = STATUS_TRANSITIONS[workItem.status];
  const timelineSteps = ['OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'];
  const currentIdx = timelineSteps.indexOf(workItem.status);

  return (
    <div style={{ padding: '24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Back */}
      <button className="btn-ghost" onClick={() => navigate('/')} style={{ marginBottom: 16, fontSize: 12 }}>
        ← Back to Dashboard
      </button>

      {/* Header card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <PriorityBadge priority={workItem.priority} />
              <StatusBadge status={workItem.status} />
              <ComponentBadge type={workItem.component_type} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>{workItem.title}</h2>
            <div style={{ display: 'flex', gap: 20, color: 'var(--text2)', fontSize: 12 }}>
              <span>Component: <strong style={{ color: 'var(--text)' }}>{workItem.component_id}</strong></span>
              <span>Signals: <strong style={{ color: 'var(--text)' }}>{workItem.signal_count.toLocaleString()}</strong></span>
              <span>Created: <strong style={{ color: 'var(--text)' }}>
                {formatDistanceToNow(new Date(workItem.created_at), { addSuffix: true })}
              </strong></span>
              {workItem.mttr_minutes && (
                <span>MTTR: <strong style={{ color: 'var(--p3)' }}>{workItem.mttr_minutes}m</strong></span>
              )}
            </div>
          </div>
          {nextStatus && (
            <button className="btn-primary" onClick={handleTransition} disabled={transitioning}>
              {transitioning ? <span className="spinner" style={{ width: 14, height: 14 }} /> : null}
              {' '}Move to {nextStatus}
            </button>
          )}
        </div>

        {error && (
          <div style={{ marginTop: 12, padding: '8px 12px', background: '#7f1d1d33',
            border: '1px solid var(--p0)', borderRadius: 6, color: 'var(--p0)', fontSize: 13 }}>
            {error}
          </div>
        )}

        {/* Status timeline */}
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 20, gap: 0 }}>
          {timelineSteps.map((step, i) => (
            <React.Fragment key={step}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 12,
                  fontWeight: 700, margin: '0 auto 4px',
                  background: i <= currentIdx ? 'var(--accent)' : 'var(--bg3)',
                  color: i <= currentIdx ? 'white' : 'var(--text3)',
                  border: i === currentIdx ? '2px solid white' : 'none',
                }}>{i + 1}</div>
                <div style={{ fontSize: 10, color: i <= currentIdx ? 'var(--text)' : 'var(--text3)',
                  fontWeight: i === currentIdx ? 700 : 400 }}>{step}</div>
              </div>
              {i < timelineSteps.length - 1 && (
                <div style={{ flex: 1, height: 2, marginBottom: 18,
                  background: i < currentIdx ? 'var(--accent)' : 'var(--bg3)' }} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {(['signals', 'rca'] as const).map(tab => (
          <button key={tab} className={activeTab === tab ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setActiveTab(tab)} style={{ textTransform: 'uppercase', fontSize: 12 }}>
            {tab === 'signals' ? `Signals (${signals.length})` : 'RCA Form'}
          </button>
        ))}
      </div>

      {/* Signals tab */}
      {activeTab === 'signals' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {signals.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text2)' }}>No signals yet</div>
          ) : (
            <div style={{ maxHeight: 500, overflowY: 'auto' }}>
              {signals.map(sig => (
                <div key={sig.id} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text3)' }}>{sig.id}</span>
                    <span style={{ fontSize: 11, color: 'var(--text3)' }}>
                      {format(new Date(sig.timestamp), 'MMM dd HH:mm:ss')}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, marginBottom: 4 }}>
                    <strong style={{ color: 'var(--text2)' }}>[{sig.errorCode}]</strong> {sig.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RCA tab */}
      {activeTab === 'rca' && (
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 15 }}>Root Cause Analysis</h3>
          {workItem.root_cause_category && (
            <div style={{ marginBottom: 16, padding: '8px 12px', background: '#14532d33',
              border: '1px solid var(--p3)', borderRadius: 6, fontSize: 12, color: 'var(--p3)' }}>
              ✓ RCA previously submitted — MTTR: {workItem.mttr_minutes}m. You may update below.
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label>Incident Start *</label>
              <input type="datetime-local" value={rca.incidentStart}
                onChange={e => setRca(p => ({ ...p, incidentStart: e.target.value }))} />
            </div>
            <div>
              <label>Incident End *</label>
              <input type="datetime-local" value={rca.incidentEnd}
                onChange={e => setRca(p => ({ ...p, incidentEnd: e.target.value }))} />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Root Cause Category *</label>
            <select value={rca.rootCauseCategory}
              onChange={e => setRca(p => ({ ...p, rootCauseCategory: e.target.value }))}>
              {ROOT_CAUSE_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Fix Applied * (min 10 chars)</label>
            <textarea value={rca.fixApplied} rows={4}
              placeholder="Describe the fix applied to resolve this incident..."
              onChange={e => setRca(p => ({ ...p, fixApplied: e.target.value }))} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Prevention Steps * (min 10 chars)</label>
            <textarea value={rca.preventionSteps} rows={4}
              placeholder="Describe steps to prevent recurrence..."
              onChange={e => setRca(p => ({ ...p, preventionSteps: e.target.value }))} />
          </div>
          {rcaError && (
            <div style={{ marginBottom: 12, padding: '8px 12px', background: '#7f1d1d33',
              border: '1px solid var(--p0)', borderRadius: 6, color: 'var(--p0)', fontSize: 13 }}>
              {rcaError}
            </div>
          )}
          {rcaSuccess && (
            <div style={{ marginBottom: 12, padding: '8px 12px', background: '#14532d33',
              border: '1px solid var(--p3)', borderRadius: 6, color: 'var(--p3)', fontSize: 13 }}>
              {rcaSuccess}
            </div>
          )}
          <button className="btn-primary" onClick={handleRCASubmit} disabled={rcaSubmitting}
            style={{ width: '100%', padding: '10px' }}>
            {rcaSubmitting ? 'Submitting...' : 'Submit RCA'}
          </button>
          {workItem.status === 'RESOLVED' && (
            <p style={{ marginTop: 8, fontSize: 12, color: 'var(--text2)', textAlign: 'center' }}>
              After submitting RCA, use "Move to CLOSED" to close this incident.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
