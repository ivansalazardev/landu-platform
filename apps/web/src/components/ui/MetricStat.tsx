import React from 'react';

export function MetricStat({
  value,
  label,
  detail,
}: {
  value: string;
  label: string;
  detail?: string;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
      <span
        className="font-mono"
        style={{
          fontSize: '1.35rem',
          fontWeight: 700,
          color: 'var(--ink-primary)',
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </span>
      <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
        {label}
      </span>
      {detail ? (
        <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{detail}</span>
      ) : null}
    </div>
  );
}
