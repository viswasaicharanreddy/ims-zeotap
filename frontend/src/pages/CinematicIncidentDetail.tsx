import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  CinematicBadge,
  GlassmorphCard,
  StatusIndicator,
  CinematicButton,
  AnimatedProgress,
  PremiumInput,
  CinematicModal,
  NotificationToast,
  AnimatedChartBar,
  CircularStat
} from '../components/CinematicUI';
import { useNotification } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';
import './CinematicIncidentDetail.css';

interface Signal {
  id: string;
  timestamp: string;
  value: number;
  severity: string;
}

interface WorkItem {
  id: string;
  component_id: string;
  component_type: string;
  priority: string;
  status: string;
  title: string;
  description: string;
  signal_count: number;
  alerts_sent: string[];
  created_at: string;
  updated_at: string;
  signals?: Signal[];
  rca?: {
    root_cause: string;
    resolution: string;
    timeline: string;
    submitted_at: string;
    submitted_by: string;
  };
}

export const CinematicIncidentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<WorkItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRCAModalOpen, setIsRCAModalOpen] = useState(false);
  const [rcaForm, setRCAForm] = useState({
    root_cause: '',
    resolution: '',
    timeline: ''
  });
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const { success, error: showError } = useNotification();
  const { theme } = useTheme();

  useEffect(() => {
    fetchIncidentDetails();
  }, [id]);

  const fetchIncidentDetails = async () => {
    try {
      const response = await fetch(`http://localhost:4000/api/work-items/${id}`);
      const data = await response.json();

      if (data.success) {
        setIncident(data.data);
      }
      setLoading(false);
    } catch (err) {
      showError('Failed to fetch incident details');
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const response = await fetch(`http://localhost:4000/api/work-items/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        setIncident(prev => prev ? { ...prev, status: newStatus } : null);
        success(`Status updated to ${newStatus}`);
        fetchIncidentDetails();
      }
    } catch (err) {
      showError('Failed to update status');
    }
  };

  const handleRCASubmit = async () => {
    if (!rcaForm.root_cause || !rcaForm.resolution) {
      showError('Please fill in all RCA fields');
      return;
    }

    try {
      const response = await fetch(`http://localhost:4000/api/work-items/${id}/rca`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rcaForm)
      });

      if (response.ok) {
        success('RCA submitted successfully');
        setIsRCAModalOpen(false);
        setRCAForm({ root_cause: '', resolution: '', timeline: '' });
        fetchIncidentDetails();
      }
    } catch (err) {
      showError('Failed to submit RCA');
    }
  };

  const getStatusVariant = (status: string) => {
    const variants: Record<string, 'success' | 'error' | 'warning' | 'info' | 'primary'> = {
      OPEN: 'error',
      INVESTIGATING: 'warning',
      RESOLVED: 'success',
      CLOSED: 'info'
    };
    return variants[status] || 'primary';
  };

  const getPriorityIcon = (priority: string): string => {
    const icons: Record<string, string> = {
      P0: '🚨',
      P1: '⚠️',
      P2: '⚡',
      P3: 'ℹ️'
    };
    return icons[priority] || '📌';
  };

  if (loading) {
    return (
      <div className={`incident-detail-page ${theme}`}>
        <div className="loading-container">
          <div className="loader" />
          <p>Loading incident details...</p>
        </div>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className={`incident-detail-page ${theme}`}>
        <div className="error-container">
          <div className="error-icon">❌</div>
          <h2>Incident Not Found</h2>
          <CinematicButton variant="primary" onClick={() => window.history.back()}>
            Go Back
          </CinematicButton>
        </div>
      </div>
    );
  }

  return (
    <div className={`incident-detail-page ${theme}`}>
      {/* Background Effects */}
      <div className="detail-bg-effects">
        <div className="detail-blob detail-blob-1" />
        <div className="detail-blob detail-blob-2" />
      </div>

      {/* Header */}
      <div className="detail-header slide-in-down">
        <div className="header-back">
          <button onClick={() => window.history.back()} className="back-btn">
            ← Back to Dashboard
          </button>
        </div>

        <div className="header-main">
          <div className="title-section">
            <div className="priority-icon">{getPriorityIcon(incident.priority)}</div>
            <div>
              <h1 className="incident-title">{incident.title}</h1>
              <p className="incident-id">ID: {incident.id}</p>
            </div>
          </div>

          <div className="header-badges">
            <CinematicBadge
              label={incident.status}
              variant={getStatusVariant(incident.status)}
              size="md"
              animated
            />
            <CinematicBadge
              label={incident.priority}
              variant={incident.priority === 'P0' ? 'error' : 'warning'}
              size="md"
            />
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats slide-in-up">
        <GlassmorphCard hoverable>
          <div className="quick-stat">
            <span className="stat-icon">📊</span>
            <div>
              <p className="stat-label">Total Signals</p>
              <p className="stat-value">{incident.signal_count}</p>
            </div>
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="quick-stat">
            <span className="stat-icon">⏰</span>
            <div>
              <p className="stat-label">Created</p>
              <p className="stat-value">
                {new Date(incident.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="quick-stat">
            <span className="stat-icon">🔔</span>
            <div>
              <p className="stat-label">Alerts Sent</p>
              <p className="stat-value">{incident.alerts_sent.length}</p>
            </div>
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="quick-stat">
            <span className="stat-icon">⚙️</span>
            <div>
              <p className="stat-label">Component</p>
              <p className="stat-value">{incident.component_id}</p>
            </div>
          </div>
        </GlassmorphCard>
      </div>

      {/* Main Content Grid */}
      <div className="detail-content">
        {/* Left Column - Details */}
        <div className="content-left slide-in-left">
          {/* Component Information */}
          <GlassmorphCard gradient className="detail-card">
            <h2 className="card-title">Component Information</h2>
            <div className="detail-rows">
              <div className="detail-row">
                <label>Component Type</label>
                <p>{incident.component_type}</p>
              </div>
              <div className="detail-row">
                <label>Description</label>
                <p>{incident.description || 'No description provided'}</p>
              </div>
              <div className="detail-row">
                <label>Last Updated</label>
                <p>{new Date(incident.updated_at).toLocaleString()}</p>
              </div>
              <div className="detail-row">
                <label>Component Status</label>
                <StatusIndicator
                  status={incident.status === 'CLOSED' ? 'offline' : 'online'}
                  size="sm"
                />
              </div>
            </div>
          </GlassmorphCard>

          {/* Signals Timeline */}
          <GlassmorphCard className="detail-card">
            <h2 className="card-title">Signal Timeline</h2>
            <div className="signals-list">
              {incident.signals && incident.signals.length > 0 ? (
                incident.signals.slice(0, 5).map((signal, idx) => (
                  <div
                    key={signal.id}
                    className="signal-item"
                    onClick={() => setSelectedSignal(signal)}
                  >
                    <div className="signal-header">
                      <span className="signal-time">
                        {new Date(signal.timestamp).toLocaleTimeString()}
                      </span>
                      <CinematicBadge
                        label={signal.severity}
                        variant={signal.severity === 'CRITICAL' ? 'error' : 'warning'}
                        size="sm"
                      />
                    </div>
                    <div className="signal-value">Value: {signal.value}</div>
                  </div>
                ))
              ) : (
                <p className="no-data">No signals recorded</p>
              )}
            </div>
          </GlassmorphCard>

          {/* Alerts Sent */}
          <GlassmorphCard className="detail-card">
            <h2 className="card-title">Alerts Sent</h2>
            <div className="alerts-list">
              {incident.alerts_sent.length > 0 ? (
                incident.alerts_sent.map((alert) => (
                  <div key={alert} className="alert-item">
                    <span className="alert-icon">📧</span>
                    <span className="alert-text">{alert}</span>
                    <CinematicBadge
                      label="Delivered"
                      variant="success"
                      size="sm"
                    />
                  </div>
                ))
              ) : (
                <p className="no-data">No alerts sent</p>
              )}
            </div>
          </GlassmorphCard>
        </div>

        {/* Right Column - Actions & RCA */}
        <div className="content-right slide-in-right">
          {/* Status Management */}
          <GlassmorphCard gradient className="detail-card">
            <h2 className="card-title">Incident Status</h2>
            <div className="status-buttons">
              {['OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'].map((status) => (
                <CinematicButton
                  key={status}
                  variant={incident.status === status ? 'gradient' : 'outline'}
                  size="md"
                  onClick={() => handleStatusChange(status)}
                  fullWidth
                >
                  {status}
                </CinematicButton>
              ))}
            </div>
          </GlassmorphCard>

          {/* RCA Section */}
          {incident.rca ? (
            <GlassmorphCard className="detail-card">
              <h2 className="card-title">Root Cause Analysis</h2>
              <div className="rca-content">
                <div className="rca-item">
                  <label>Root Cause</label>
                  <p>{incident.rca.root_cause}</p>
                </div>
                <div className="rca-item">
                  <label>Resolution</label>
                  <p>{incident.rca.resolution}</p>
                </div>
                <div className="rca-item">
                  <label>Timeline</label>
                  <p>{incident.rca.timeline}</p>
                </div>
                <div className="rca-item">
                  <label>Submitted By</label>
                  <p>{incident.rca.submitted_by}</p>
                </div>
                <div className="rca-item">
                  <label>Submitted At</label>
                  <p>{new Date(incident.rca.submitted_at).toLocaleString()}</p>
                </div>
              </div>
            </GlassmorphCard>
          ) : (
            <GlassmorphCard className="detail-card">
              <h2 className="card-title">Root Cause Analysis</h2>
              <p className="no-rca">No RCA submitted yet</p>
              <CinematicButton
                variant="gradient"
                fullWidth
                onClick={() => setIsRCAModalOpen(true)}
              >
                Submit RCA
              </CinematicButton>
            </GlassmorphCard>
          )}

          {/* Performance Metrics */}
          <GlassmorphCard className="detail-card">
            <h2 className="card-title">Incident Metrics</h2>
            <div className="metrics-container">
              <div className="metric-item">
                <label>Response Rate</label>
                <AnimatedProgress
                  value={85}
                  max={100}
                  variant="success"
                  showLabel
                />
              </div>
              <div className="metric-item">
                <label>Resolution Progress</label>
                <CircularStat
                  value={incident.status === 'CLOSED' ? 100 : 65}
                  max={100}
                  label="Progress"
                  size="sm"
                  color="#667eea"
                />
              </div>
            </div>
          </GlassmorphCard>

          {/* Quick Actions */}
          <GlassmorphCard className="detail-card">
            <h2 className="card-title">Quick Actions</h2>
            <div className="action-buttons">
              <CinematicButton
                variant="primary"
                fullWidth
                onClick={() => window.print()}
              >
                🖨️ Print Report
              </CinematicButton>
              <CinematicButton
                variant="secondary"
                fullWidth
              >
                📤 Export as PDF
              </CinematicButton>
              <CinematicButton
                variant="outline"
                fullWidth
              >
                🔗 Share Incident
              </CinematicButton>
            </div>
          </GlassmorphCard>
        </div>
      </div>

      {/* RCA Modal */}
      <CinematicModal
        isOpen={isRCAModalOpen}
        onClose={() => setIsRCAModalOpen(false)}
        title="Submit Root Cause Analysis"
        size="lg"
        actions={
          <div style={{ display: 'flex', gap: '10px' }}>
            <CinematicButton
              variant="secondary"
              onClick={() => setIsRCAModalOpen(false)}
            >
              Cancel
            </CinematicButton>
            <CinematicButton
              variant="gradient"
              onClick={handleRCASubmit}
            >
              Submit RCA
            </CinematicButton>
          </div>
        }
      >
        <div className="rca-form">
          <div className="form-group">
            <label>Root Cause *</label>
            <textarea
              placeholder="What was the root cause of this incident?"
              value={rcaForm.root_cause}
              onChange={(e) => setRCAForm({ ...rcaForm, root_cause: e.target.value })}
              className="form-textarea"
            />
          </div>
          <div className="form-group">
            <label>Resolution *</label>
            <textarea
              placeholder="How was this incident resolved?"
              value={rcaForm.resolution}
              onChange={(e) => setRCAForm({ ...rcaForm, resolution: e.target.value })}
              className="form-textarea"
            />
          </div>
          <div className="form-group">
            <label>Timeline (Optional)</label>
            <textarea
              placeholder="Timeline of the incident and resolution steps"
              value={rcaForm.timeline}
              onChange={(e) => setRCAForm({ ...rcaForm, timeline: e.target.value })}
              className="form-textarea"
            />
          </div>
        </div>
      </CinematicModal>

      {/* Signal Detail Modal */}
      {selectedSignal && (
        <CinematicModal
          isOpen={!!selectedSignal}
          onClose={() => setSelectedSignal(null)}
          title="Signal Details"
          size="md"
        >
          <div className="signal-details">
            <div className="detail-item">
              <label>Signal ID</label>
              <p>{selectedSignal.id}</p>
            </div>
            <div className="detail-item">
              <label>Timestamp</label>
              <p>{new Date(selectedSignal.timestamp).toLocaleString()}</p>
            </div>
            <div className="detail-item">
              <label>Value</label>
              <p className="value-display">{selectedSignal.value}</p>
            </div>
            <div className="detail-item">
              <label>Severity</label>
              <CinematicBadge
                label={selectedSignal.severity}
                variant={selectedSignal.severity === 'CRITICAL' ? 'error' : 'warning'}
                size="md"
              />
            </div>
          </div>
        </CinematicModal>
      )}
    </div>
  );
};

export default CinematicIncidentDetail;
