import React from 'react';
import { Badge } from './Badge';

export function PainScoreGauge({
  score,
  threshold = 13,
}: {
  score: number;
  threshold?: number;
}) {
  const clamped = Math.max(0, Math.min(20, score));
  const qualified = clamped >= threshold;
  const pct = (clamped / 20) * 100;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '14px 16px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-subtle)',
        border: '1px solid var(--border-hairline)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <span className="kicker" style={{ color: 'var(--ink-secondary)' }}>
          Mom Test Pain Score
        </span>
        <Badge tone={qualified ? 'forest' : 'amber'} mono>
          {clamped}/20 · {qualified ? 'Apto Licitación' : `Requiere ≥ ${threshold}`}
        </Badge>
      </div>
      <div
        style={{
          position: 'relative',
          height: '8px',
          borderRadius: '999px',
          background: 'var(--border-hairline)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: qualified ? 'var(--accent-forest)' : 'var(--accent-amber)',
            transition: 'width 0.25s ease',
          }}
        />
      </div>
      <div
        className="font-mono"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.7rem',
          color: 'var(--ink-muted)',
        }}
      >
        <span>0 Exploratorio</span>
        <span>Umbral {threshold}/20</span>
        <span>20 Urgencia Alta</span>
      </div>
    </div>
  );
}
