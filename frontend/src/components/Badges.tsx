import React from 'react';

export function PriorityBadge({ priority }: { priority: string }) {
  return <span className={`badge badge-${priority.toLowerCase()}`}>{priority}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

export function ComponentBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    RDBMS: '#1d4ed8', API: '#7c3aed', CACHE: '#d97706',
    QUEUE: '#0891b2', NOSQL: '#16a34a', MCP_HOST: '#db2777',
  };
  return (
    <span className="badge mono" style={{
      background: (colors[type] || '#374151') + '33',
      color: colors[type] || '#9ca3af',
    }}>{type}</span>
  );
}
