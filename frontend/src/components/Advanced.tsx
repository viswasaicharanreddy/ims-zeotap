import React from 'react';

// Advanced Table Component
export interface TableColumn<T> {
  key: keyof T;
  label: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: number;
}

export interface TableProps<T extends { id: string }> {
  columns: TableColumn<T>[];
  data: T[];
  loading?: boolean;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  onSelectionChange?: (selected: string[]) => void;
  pageSize?: number;
}

export function AdvancedTable<T extends { id: string }>({
  columns,
  data,
  loading,
  onRowClick,
  selectable,
  onSelectionChange,
  pageSize = 20,
}: TableProps<T>) {
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const handleToggle = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelected(newSelected);
    onSelectionChange?.(Array.from(newSelected));
  };

  if (loading) {
    return <div style={{ padding: 20, textAlign: 'center' }}>Loading...</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 14,
      }}>
        <thead>
          <tr style={{
            background: 'var(--bg3)',
            borderBottom: '2px solid var(--border)',
          }}>
            {selectable && (
              <th style={{ padding: 12, textAlign: 'left', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={selected.size === data.length && data.length > 0}
                  onChange={() => {
                    if (selected.size === data.length) {
                      setSelected(new Set());
                      onSelectionChange?.([]);
                    } else {
                      const newSelected = new Set(data.map(d => d.id));
                      setSelected(newSelected);
                      onSelectionChange?.(Array.from(newSelected));
                    }
                  }}
                />
              </th>
            )}
            {columns.map(col => (
              <th
                key={String(col.key)}
                style={{
                  padding: 12,
                  textAlign: 'left',
                  fontWeight: 600,
                  width: col.width,
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map(row => (
            <tr
              key={row.id}
              style={{
                borderBottom: '1px solid var(--border)',
                cursor: onRowClick ? 'pointer' : 'default',
                background: selected.has(row.id) ? 'var(--bg3)' : 'transparent',
              }}
              onClick={() => onRowClick?.(row)}
            >
              {selectable && (
                <td style={{ padding: 12 }}>
                  <input
                    type="checkbox"
                    checked={selected.has(row.id)}
                    onChange={() => handleToggle(row.id)}
                    onClick={e => e.stopPropagation()}
                  />
                </td>
              )}
              {columns.map(col => (
                <td key={String(col.key)} style={{ padding: 12 }}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Modal Component
export interface ModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({ isOpen, title, onClose, children, footer, size = 'md' }: ModalProps) {
  if (!isOpen) return null;

  const maxWidth = { sm: 400, md: 600, lg: 900 }[size];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'var(--bg1)',
        borderRadius: 12,
        maxWidth,
        width: '90%',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
      }}>
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 24,
              cursor: 'pointer',
              color: 'var(--text2)',
            }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          {children}
        </div>

        {footer && (
          <div style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            gap: 12,
            justifyContent: 'flex-end',
          }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// Alert/Banner Component
export interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  onClose?: () => void;
  closeable?: boolean;
}

export function Alert({ type, title, message, onClose, closeable = true }: AlertProps) {
  const colors = {
    success: { bg: '#ecfdf5', border: '#10b981', text: '#065f46' },
    error: { bg: '#fef2f2', border: '#ef4444', text: '#7f1d1d' },
    warning: { bg: '#fffbeb', border: '#f59e0b', text: '#78350f' },
    info: { bg: '#eff6ff', border: '#3b82f6', text: '#1e3a8a' },
  };

  const color = colors[type];

  return (
    <div style={{
      background: color.bg,
      border: `2px solid ${color.border}`,
      borderRadius: 8,
      padding: '16px',
      marginBottom: '16px',
    }}>
      <div style={{ color: color.text }}>
        {title && <div style={{ fontWeight: 600, marginBottom: 4 }}>{title}</div>}
        <div>{message}</div>
      </div>
      {closeable && onClose && (
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            right: 12,
            top: 12,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: color.text,
            fontSize: 18,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
