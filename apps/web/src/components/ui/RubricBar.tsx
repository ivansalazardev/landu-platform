import React from 'react';

export interface RubricBreakdown {
  technicalFit: number; // max 35
  bayesianHistory: number; // max 25
  netViability: number; // max 25
  clarityAndRisk: number; // max 15
}

const ITEMS: Array<{
  key: keyof RubricBreakdown;
  label: string;
  max: number;
  color: string;
}> = [
  { key: 'technicalFit', label: 'Adecuación Técnica', max: 35, color: '#0E4D58' },
  { key: 'bayesianHistory', label: 'Historial Bayesiano', max: 25, color: '#1F8A70' },
  { key: 'netViability', label: 'Viabilidad & Paridad', max: 25, color: '#111315' },
  { key: 'clarityAndRisk', label: 'Claridad & Riesgos', max: 15, color: '#A1540A' },
];

export function RubricBar({
  breakdown,
  compact = false,
}: {
  breakdown: RubricBreakdown;
  compact?: boolean;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '8px' : '12px' }}>
      {ITEMS.map((item) => {
        const value = Math.max(0, Math.min(item.max, breakdown[item.key]));
        const ratio = value / item.max;
        return (
          <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                fontSize: compact ? '0.76rem' : '0.82rem',
              }}
            >
              <span style={{ color: 'var(--ink-secondary)', fontWeight: 500 }}>{item.label}</span>
              <span className="font-mono" style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
                {value.toFixed(1).replace('.', ',')}{' '}
                <span style={{ color: 'var(--ink-muted)', fontWeight: 400 }}>/ {item.max}</span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={item.label}
              aria-valuemin={0}
              aria-valuemax={item.max}
              aria-valuenow={Number(value.toFixed(1))}
              style={{
                height: compact ? '6px' : '8px',
                borderRadius: '999px',
                background: 'var(--bg-subtle)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  background: item.color,
                  borderRadius: '999px',
                  transformOrigin: 'left center',
                  transform: `scaleX(${ratio})`,
                  transition: 'transform 220ms cubic-bezier(0.2, 0, 0, 1)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
