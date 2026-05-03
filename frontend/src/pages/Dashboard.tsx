import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { imsApi, DashboardState, WorkItem } from '../api/client';
import { useWebSocket, WSMessage } from '../hooks/useWebSocket';
import { PriorityBadge, StatusBadge, ComponentBadge } from '../components/Badges';

export default function Dashboard() {
  const [dashboard, setDashboard] = useState<DashboardState | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const { data } = await imsApi.getDashboard();
      setDashboard(data);
    } catch { /* retry on next WS event */ }
    finally { setLoading(false); }
  }, []);

  const handleWS = useCallback((msg: WSMessage) => {
    if (['WORK_ITEM_UPDATED', 'SIGNAL_RECEIVED', 'RCA_SUBMITTED'].includes(msg.type)) {
      fetchDashboard();
    }
  }, [fetchDashboard]);

  const { connected } = useWebSocket(handleWS);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  // Auto-refresh every 30s
  useEffect(() => {
    const t = setInterval(fetchDashboard, 30_000);
    return () => clearInterval(t);
  }, [fetchDashboard]);

  const filtered = dashboard?.recentWorkItems.filter(w =>
    !filter || w.status === filter
  ) ?? [];

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Incident Management</h1>
          <p style={{ color: 'var(--text2)', fontSize: 13 }}>
            Live feed · {dashboard ? formatDistanceToNow(new Date(dashboard.lastUpdated), { addSuffix: true }) : '—'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: connected ? 'var(--p3)' : 'var(--p0)',
            display: 'inline-block',
          }} className={connected ? 'pulse' : ''} />
          <span style={{ color: 'var(--text2)', fontSize: 12 }}>{connected ? 'Live' : 'Disconnected'}</span>
        </div>
      </div>

      {/* Stats */}
      {dashboard && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Open', value: dashboard.totalOpen, color: 'var(--open)' },
            { label: 'Investigating', value: dashboard.totalInvestigating, color: '#a855f7' },
            { label: 'Resolved', value: dashboard.totalResolved, color: 'var(--p3)' },
            { label: 'Closed', value: dashboard.totalClosed, color: 'var(--text3)' },
          ].map(({ label, value, color }) => (
            <div key={label} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['', 'OPEN', 'INVESTIGATING', 'RESOLVED'].map(s => (
          <button
            key={s}
            className={filter === s ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setFilter(s)}
          >{s || 'All Active'}</button>
        ))}
      </div>

      {/* Work Items Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--text2)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✓</div>
          <div>No active incidents</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Priority', 'Component', 'Title', 'Signals', 'Status', 'Age', ''].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11,
                    fontWeight: 600, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item: WorkItem) => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg3)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ padding: '12px 16px' }}><PriorityBadge priority={item.priority} /></td>
                  <td style={{ padding: '12px 16px' }}><ComponentBadge type={item.component_type} /></td>
                  <td style={{ padding: '12px 16px', maxWidth: 300 }}>
                    <div style={{ fontWeight: 500, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.title}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {item.id.slice(0, 8)}…
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text2)', fontWeight: 600 }}>
                    {(item.signal_count || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '12px 16px' }}><StatusBadge status={item.status} /></td>
                  <td style={{ padding: '12px 16px', color: 'var(--text3)', fontSize: 12 }}>
                    {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <Link to={`/incidents/${item.id}`}>
                      <button className="btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }}>
                        View →
                      </button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
