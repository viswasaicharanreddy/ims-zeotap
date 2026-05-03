import React, { useState, useEffect } from 'react';
import {
  CinematicBadge,
  GlassmorphCard,
  StatusIndicator,
  CinematicButton,
  AnimatedCounter,
  AnimatedProgress,
  CircularStat,
  FloatingActionButton,
  NotificationToast,
  CinematicModal
} from '../components/CinematicUI';
import { useNotification } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';
import './CinematicDashboard.css';

interface WorkItem {
  id: string;
  component_id: string;
  component_type: string;
  priority: string;
  status: string;
  title: string;
  signal_count: number;
  alerts_sent: string[];
  created_at: string;
  updated_at: string;
}

interface DashboardStats {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  closed: number;
  averageResolutionTime: number;
  mttr: number;
}

export const CinematicDashboard: React.FC = () => {
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    closed: 0,
    averageResolutionTime: 0,
    mttr: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<WorkItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const { success, error: showError } = useNotification();
  const { theme } = useTheme();

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/work-items/dashboard/state');
      const data = await response.json();
      
      if (data.success) {
        setWorkItems(data.data.workItems);
        setStats({
          total: data.data.workItems.length,
          open: data.data.statusCounts.OPEN || 0,
          investigating: data.data.statusCounts.INVESTIGATING || 0,
          resolved: data.data.statusCounts.RESOLVED || 0,
          closed: data.data.statusCounts.CLOSED || 0,
          averageResolutionTime: data.data.averageResolutionTime || 0,
          mttr: data.data.mttr || 0
        });
      }
      setLoading(false);
    } catch (err) {
      showError('Failed to fetch dashboard data');
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData();
    success('Dashboard refreshed');
  };

  const getPriorityColor = (priority: string): string => {
    const colors: Record<string, string> = {
      P0: '#ef4444',
      P1: '#f97316',
      P2: '#f59e0b',
      P3: '#3b82f6'
    };
    return colors[priority] || '#667eea';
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

  const filteredItems = filter === 'all' ? workItems : workItems.filter(item => item.status === filter);

  return (
    <div className={`cinematic-dashboard ${theme}`}>
      {/* Background Effects */}
      <div className="dashboard-bg-effects">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      {/* Header Section */}
      <div className="dashboard-header slide-in-down">
        <div className="header-content">
          <div>
            <h1 className="header-title">Incident Management System</h1>
            <p className="header-subtitle">Real-time monitoring and incident response</p>
          </div>
          <div className="header-actions">
            <CinematicButton
              variant="outline"
              size="md"
              onClick={handleRefresh}
            >
              🔄 Refresh
            </CinematicButton>
            <CinematicButton
              variant="gradient"
              size="md"
              onClick={() => setIsModalOpen(true)}
            >
              ➕ New Incident
            </CinematicButton>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid slide-in-up">
        <GlassmorphCard hoverable gradient>
          <div className="stat-card">
            <div className="stat-header">
              <h3 className="stat-label">Total Incidents</h3>
              <StatusIndicator status="online" size="sm" />
            </div>
            <div className="stat-value">
              <AnimatedCounter from={0} to={stats.total} />
            </div>
            <AnimatedProgress
              value={stats.total}
              max={100}
              variant="primary"
              showLabel={false}
            />
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="stat-card">
            <div className="stat-header">
              <h3 className="stat-label">Open Issues</h3>
              <CinematicBadge label="Active" variant="error" size="sm" animated />
            </div>
            <div className="stat-value stat-error">
              <AnimatedCounter from={0} to={stats.open} />
            </div>
            <AnimatedProgress
              value={stats.open}
              max={100}
              variant="error"
              showLabel={false}
            />
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="stat-card">
            <div className="stat-header">
              <h3 className="stat-label">Investigating</h3>
              <CinematicBadge label="In Progress" variant="warning" size="sm" animated />
            </div>
            <div className="stat-value stat-warning">
              <AnimatedCounter from={0} to={stats.investigating} />
            </div>
            <AnimatedProgress
              value={stats.investigating}
              max={100}
              variant="warning"
              showLabel={false}
            />
          </div>
        </GlassmorphCard>

        <GlassmorphCard hoverable>
          <div className="stat-card">
            <div className="stat-header">
              <h3 className="stat-label">Resolved</h3>
              <CinematicBadge label="Fixed" variant="success" size="sm" />
            </div>
            <div className="stat-value stat-success">
              <AnimatedCounter from={0} to={stats.resolved} />
            </div>
            <AnimatedProgress
              value={stats.resolved}
              max={100}
              variant="success"
              showLabel={false}
            />
          </div>
        </GlassmorphCard>
      </div>

      {/* Metrics Section */}
      <div className="metrics-section slide-in-up">
        <div className="metrics-grid">
          <GlassmorphCard gradient className="metric-card">
            <div className="metric-content">
              <h3>MTTR</h3>
              <div className="metric-value">
                <AnimatedCounter from={0} to={stats.mttr} suffix=" min" />
              </div>
              <p className="metric-description">Mean Time to Recovery</p>
            </div>
            <CircularStat
              value={stats.mttr}
              max={180}
              label="Minutes"
              size="md"
              color="#667eea"
            />
          </GlassmorphCard>

          <GlassmorphCard className="metric-card">
            <div className="metric-content">
              <h3>Avg. Resolution</h3>
              <div className="metric-value">
                <AnimatedCounter from={0} to={stats.averageResolutionTime} suffix=" min" />
              </div>
              <p className="metric-description">Average time to resolution</p>
            </div>
          </GlassmorphCard>

          <GlassmorphCard className="metric-card">
            <div className="metric-content">
              <h3>Success Rate</h3>
              <div className="metric-value">
                {stats.total > 0 ? (
                  <AnimatedCounter
                    from={0}
                    to={Math.round(((stats.resolved + stats.closed) / stats.total) * 100)}
                    suffix="%"
                  />
                ) : (
                  '0%'
                )}
              </div>
              <p className="metric-description">Resolved / Total</p>
            </div>
          </GlassmorphCard>
        </div>
      </div>

      {/* Filter Section */}
      <div className="filter-section slide-in-up">
        <div className="filter-tabs">
          {['all', 'OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'].map((status) => (
            <button
              key={status}
              className={`filter-tab ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status === 'all' ? 'All' : status}
              <span className="tab-count">
                {status === 'all'
                  ? stats.total
                  : stats[status.toLowerCase() as keyof DashboardStats] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Work Items List */}
      <div className="work-items-section">
        <h2 className="section-title">Active Incidents</h2>
        <div className="work-items-grid">
          {loading ? (
            <div className="loading-state">
              <div className="loader" />
              <p>Loading incidents...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✨</div>
              <h3>All Clear!</h3>
              <p>No incidents to display</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <GlassmorphCard
                key={item.id}
                hoverable
                onClick={() => {
                  setSelectedItem(item);
                  setIsModalOpen(true);
                }}
                className="work-item-card slide-in-up"
              >
                <div className="work-item-header">
                  <div>
                    <h3 className="work-item-title">{item.title}</h3>
                    <p className="work-item-component">{item.component_id}</p>
                  </div>
                  <div className="work-item-badges">
                    <CinematicBadge
                      label={item.priority}
                      variant={item.priority === 'P0' ? 'error' : item.priority === 'P1' ? 'warning' : 'info'}
                      size="sm"
                    />
                    <CinematicBadge
                      label={item.status}
                      variant={getStatusVariant(item.status)}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="work-item-stats">
                  <div className="stat-item">
                    <span className="stat-icon">📊</span>
                    <div>
                      <p className="stat-label">Signals</p>
                      <p className="stat-number">{item.signal_count}</p>
                    </div>
                  </div>
                  <div className="stat-item">
                    <span className="stat-icon">⏰</span>
                    <div>
                      <p className="stat-label">Created</p>
                      <p className="stat-number">
                        {new Date(item.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="stat-item">
                    <span className="stat-icon">📢</span>
                    <div>
                      <p className="stat-label">Alerts</p>
                      <p className="stat-number">{item.alerts_sent.length}</p>
                    </div>
                  </div>
                </div>

                <div className="work-item-footer">
                  <StatusIndicator
                    status={item.status === 'CLOSED' ? 'offline' : 'online'}
                    label={item.component_type}
                    size="sm"
                  />
                  <CinematicButton variant="ghost" size="sm">
                    View Details →
                  </CinematicButton>
                </div>
              </GlassmorphCard>
            ))
          )}
        </div>
      </div>

      {/* Details Modal */}
      <CinematicModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedItem(null);
        }}
        title={selectedItem ? selectedItem.title : 'New Incident'}
        size="lg"
        actions={
          <div style={{ display: 'flex', gap: '10px' }}>
            <CinematicButton
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                setSelectedItem(null);
              }}
            >
              Close
            </CinematicButton>
            <CinematicButton variant="gradient">
              {selectedItem ? 'Update' : 'Create'} Incident
            </CinematicButton>
          </div>
        }
      >
        {selectedItem ? (
          <div className="modal-incident-details">
            <div className="detail-grid">
              <div className="detail-item">
                <label>Component</label>
                <p>{selectedItem.component_id}</p>
              </div>
              <div className="detail-item">
                <label>Type</label>
                <p>{selectedItem.component_type}</p>
              </div>
              <div className="detail-item">
                <label>Priority</label>
                <CinematicBadge label={selectedItem.priority} variant="primary" size="sm" />
              </div>
              <div className="detail-item">
                <label>Status</label>
                <CinematicBadge
                  label={selectedItem.status}
                  variant={getStatusVariant(selectedItem.status)}
                  size="sm"
                />
              </div>
              <div className="detail-item full-width">
                <label>Signals</label>
                <p>{selectedItem.signal_count} signals received</p>
              </div>
              <div className="detail-item full-width">
                <label>Alerts Sent</label>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  {selectedItem.alerts_sent.length > 0
                    ? selectedItem.alerts_sent.map((alert) => (
                        <CinematicBadge key={alert} label={alert} variant="info" size="sm" />
                      ))
                    : <p>No alerts sent</p>}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="new-incident-form">
            <p>Form to create new incident will go here</p>
          </div>
        )}
      </CinematicModal>

      {/* Floating Action Button */}
      <FloatingActionButton
        icon="🔔"
        variant="primary"
        position="bottom-right"
        onClick={() => success('Notifications enabled')}
      />
    </div>
  );
};

export default CinematicDashboard;
