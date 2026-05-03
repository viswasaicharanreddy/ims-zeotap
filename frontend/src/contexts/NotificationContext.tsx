import React, { createContext, useContext, useReducer, ReactNode } from 'react';

// Notification types
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface NotificationState {
  notifications: Notification[];
}

interface NotificationAction {
  type: 'ADD' | 'REMOVE' | 'CLEAR';
  payload?: any;
}

const NotificationContext = createContext<{
  state: NotificationState;
  dispatch: React.Dispatch<NotificationAction>;
} | null>(null);

const notificationReducer = (state: NotificationState, action: NotificationAction): NotificationState => {
  switch (action.type) {
    case 'ADD':
      return { notifications: [...state.notifications, action.payload] };
    case 'REMOVE':
      return { notifications: state.notifications.filter(n => n.id !== action.payload) };
    case 'CLEAR':
      return { notifications: [] };
    default:
      return state;
  }
};

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(notificationReducer, { notifications: [] });

  return (
    <NotificationContext.Provider value={{ state, dispatch }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within NotificationProvider');

  const { dispatch } = context;
  const { v4: uuidv4 } = require('uuid');

  return {
    success: (message: string, duration = 3000) => {
      const id = uuidv4();
      dispatch({ type: 'ADD', payload: { id, type: 'success', message, duration } });
      setTimeout(() => dispatch({ type: 'REMOVE', payload: id }), duration);
    },
    error: (message: string, duration = 5000) => {
      const id = uuidv4();
      dispatch({ type: 'ADD', payload: { id, type: 'error', message, duration } });
      setTimeout(() => dispatch({ type: 'REMOVE', payload: id }), duration);
    },
    warning: (message: string, duration = 4000) => {
      const id = uuidv4();
      dispatch({ type: 'ADD', payload: { id, type: 'warning', message, duration } });
      setTimeout(() => dispatch({ type: 'REMOVE', payload: id }), duration);
    },
    info: (message: string, duration = 3000) => {
      const id = uuidv4();
      dispatch({ type: 'ADD', payload: { id, type: 'info', message, duration } });
      setTimeout(() => dispatch({ type: 'REMOVE', payload: id }), duration);
    },
    remove: (id: string) => dispatch({ type: 'REMOVE', payload: id }),
    clear: () => dispatch({ type: 'CLEAR' }),
  };
}

export function NotificationContainer() {
  const context = useContext(NotificationContext);
  if (!context) return null;

  const { state } = context;

  return (
    <div style={{
      position: 'fixed',
      top: 20,
      right: 20,
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      maxWidth: 400,
    }}>
      {state.notifications.map(notification => (
        <div
          key={notification.id}
          style={{
            padding: '12px 16px',
            borderRadius: 8,
            background: {
              success: '#10b981',
              error: '#ef4444',
              warning: '#f59e0b',
              info: '#3b82f6',
            }[notification.type],
            color: 'white',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            animation: 'slideIn 0.3s ease-out',
          }}
        >
          {notification.message}
        </div>
      ))}
    </div>
  );
}
