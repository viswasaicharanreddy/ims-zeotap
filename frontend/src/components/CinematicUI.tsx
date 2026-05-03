import React, { ReactNode } from 'react';
import './cinematic.css';

/* ========== Cinematic UI Components ========== */

/* 1. Premium Badge Component */
interface BadgeProps {
  label: string;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'primary';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  icon?: ReactNode;
}

export const CinematicBadge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  animated = false,
  icon
}) => {
  return (
    <div className={`cinematic-badge badge-${variant} badge-${size} ${animated ? 'animated' : ''}`}>
      {icon && <span className="badge-icon">{icon}</span>}
      <span className="badge-label">{label}</span>
    </div>
  );
};

/* 2. Glassmorphism Card */
interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  gradient?: boolean;
}

export const GlassmorphCard: React.FC<CardProps> = ({
  children,
  className = '',
  onClick,
  hoverable = true,
  gradient = false
}) => {
  return (
    <div
      className={`glassmorphism-card ${hoverable ? 'hoverable' : ''} ${gradient ? 'gradient-bg' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

/* 3. Animated Status Indicator */
interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'idle' | 'error';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  size = 'md'
}) => {
  const statusColors: Record<string, string> = {
    online: '#10b981',
    offline: '#6b7280',
    idle: '#f59e0b',
    error: '#ef4444'
  };

  return (
    <div className={`status-indicator status-${status} size-${size}`}>
      <span className="status-dot" style={{ backgroundColor: statusColors[status] }} />
      {label && <span className="status-label">{label}</span>}
    </div>
  );
};

/* 4. Cinematic Button */
interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'gradient';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  onClick?: () => void;
  className?: string;
  fullWidth?: boolean;
}

export const CinematicButton: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  onClick,
  className = '',
  fullWidth = false
}) => {
  return (
    <button
      className={`cinematic-button btn-${variant} btn-${size} ${disabled ? 'disabled' : ''} ${loading ? 'loading' : ''} ${fullWidth ? 'full-width' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading && <span className="loader" />}
      {icon && <span className="btn-icon">{icon}</span>}
      {children}
    </button>
  );
};

/* 5. Gradient Divider */
export const GradientDivider: React.FC<{ variant?: string }> = ({ variant = 'primary' }) => {
  return <div className={`gradient-divider gradient-${variant}`} />;
};

/* 6. Animated Counter */
interface CounterProps {
  from: number;
  to: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
}

export const AnimatedCounter: React.FC<CounterProps> = ({
  from = 0,
  to = 100,
  duration = 2,
  suffix = '',
  prefix = ''
}) => {
  const [count, setCount] = React.useState(from);

  React.useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      setCount(Math.floor(from + (to - from) * progress));
      
      if (progress === 1) clearInterval(interval);
    }, 10);

    return () => clearInterval(interval);
  }, [from, to, duration]);

  return (
    <span className="animated-counter">
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  );
};

/* 7. Premium Input */
interface InputProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  icon?: ReactNode;
  error?: string;
  disabled?: boolean;
  type?: string;
  className?: string;
}

export const PremiumInput: React.FC<InputProps> = ({
  placeholder,
  value,
  onChange,
  icon,
  error,
  disabled = false,
  type = 'text',
  className = ''
}) => {
  return (
    <div className={`premium-input-wrapper ${error ? 'error' : ''} ${className}`}>
      {icon && <span className="input-icon">{icon}</span>}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="premium-input"
      />
      {error && <span className="input-error">{error}</span>}
    </div>
  );
};

/* 8. Cinematic Modal */
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  actions?: ReactNode;
}

export const CinematicModal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  actions
}) => {
  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className={`cinematic-modal modal-${size} slide-in-down`}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-footer">{actions}</div>}
      </div>
    </>
  );
};

/* 9. Notification Toast */
interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  onClose?: () => void;
}

export const NotificationToast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  duration = 3000,
  onClose
}) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div className={`notification-toast toast-${type} slide-in-right`}>
      <div className="toast-content">{message}</div>
      <button className="toast-close" onClick={onClose}>✕</button>
    </div>
  );
};

/* 10. Loading Skeleton */
interface SkeletonProps {
  count?: number;
  height?: number;
  circle?: boolean;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonProps> = ({
  count = 3,
  height = 20,
  circle = false,
  className = ''
}) => {
  return (
    <div className={`skeleton-loader ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`skeleton-item ${circle ? 'circle' : ''}`}
          style={{ height: `${height}px` }}
        />
      ))}
    </div>
  );
};

/* 11. Animated Progress Bar */
interface ProgressProps {
  value: number;
  max?: number;
  label?: string;
  variant?: 'primary' | 'success' | 'warning' | 'error';
  animated?: boolean;
  showLabel?: boolean;
}

export const AnimatedProgress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  label,
  variant = 'primary',
  animated = true,
  showLabel = true
}) => {
  const percentage = (value / max) * 100;

  return (
    <div className="progress-container">
      {showLabel && label && <span className="progress-label">{label}</span>}
      <div className="progress-bar-wrapper">
        <div
          className={`progress-bar progress-${variant} ${animated ? 'animated' : ''}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && <span className="progress-value">{Math.round(percentage)}%</span>}
    </div>
  );
};

/* 12. Tooltip */
interface TooltipProps {
  children: ReactNode;
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const Tooltip: React.FC<TooltipProps> = ({
  children,
  content,
  position = 'top'
}) => {
  return (
    <div className={`tooltip-wrapper tooltip-${position}`}>
      {children}
      <div className="tooltip-content">{content}</div>
    </div>
  );
};

/* 13. Floating Action Button */
interface FABProps {
  icon: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'error';
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

export const FloatingActionButton: React.FC<FABProps> = ({
  icon,
  onClick,
  variant = 'primary',
  position = 'bottom-right'
}) => {
  return (
    <button
      className={`floating-action-btn fab-${variant} fab-${position} float`}
      onClick={onClick}
      title="Action"
    >
      {icon}
    </button>
  );
};

/* 14. Animated Chart Bar */
interface ChartBarProps {
  label: string;
  value: number;
  max: number;
  color?: string;
  animated?: boolean;
}

export const AnimatedChartBar: React.FC<ChartBarProps> = ({
  label,
  value,
  max,
  color = '#667eea',
  animated = true
}) => {
  return (
    <div className="chart-bar-wrapper">
      <span className="chart-label">{label}</span>
      <div className="chart-bar">
        <div
          className={`chart-fill ${animated ? 'animated' : ''}`}
          style={{
            width: `${(value / max) * 100}%`,
            backgroundColor: color
          }}
        />
      </div>
      <span className="chart-value">{value}</span>
    </div>
  );
};

/* 15. Circular Stat */
interface CircularStatProps {
  value: number;
  max: number;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

export const CircularStat: React.FC<CircularStatProps> = ({
  value,
  max,
  label,
  size = 'md',
  color = '#667eea'
}) => {
  const percentage = (value / max) * 100;
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (percentage / 100) * circumference;

  const sizeMap = { sm: 100, md: 150, lg: 200 };
  const diameter = sizeMap[size];

  return (
    <div className={`circular-stat circular-${size}`}>
      <svg width={diameter} height={diameter}>
        <circle
          cx={diameter / 2}
          cy={diameter / 2}
          r="45"
          fill="none"
          stroke="var(--bg-tertiary)"
          strokeWidth="8"
        />
        <circle
          cx={diameter / 2}
          cy={diameter / 2}
          r="45"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="animated-circle"
        />
      </svg>
      <div className="circular-content">
        <span className="circular-value">{value}</span>
        <span className="circular-label">{label}</span>
      </div>
    </div>
  );
};
