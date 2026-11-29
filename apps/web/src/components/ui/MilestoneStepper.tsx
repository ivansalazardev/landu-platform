import React from 'react';
import { Badge, type BadgeTone } from './Badge';

export interface MilestoneStepItem {
  number: number;
  weightPct: number;
  title: string;
  amountEur: number;
  state?: string;
}

function mapStateTone(state?: string): { label: string; tone: BadgeTone } {
  switch (state) {
    case 'SETTLED_90_10':
      return { label: 'Liquidado 90/10', tone: 'forest' };
    case 'APPROVED':
    case 'AUTO_APPROVED_5D':
      return { label: 'Aprobado', tone: 'forest' };
    case 'DELIVERED_REVIEW':
      return { label: 'Revisión 5d hábiles', tone: 'amber' };
    case 'DISPUTE_72H':
    case 'PUNCH_LIST':
      return { label: 'Mediación 72h', tone: 'danger' };
    case 'ESCROW_FUNDED':
    case 'IN_PROGRESS':
      return { label: 'En Escrow / Ejecución', tone: 'ink' };
    default:
      return { label: 'Pendiente Fondeo', tone: 'neutral' };
  }
}

export function MilestoneStepper({
  milestones,
  totalEur,
}: {
  milestones: MilestoneStepItem[];
  totalEur: number;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <span className="kicker">Escrow SEPA · Hitos 20 / 40 / 30 / 10</span>
        <span className="font-mono" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
          Total cerrado: {totalEur.toLocaleString('es-ES')} €
        </span>
      </div>

      {/* Proportional visual bar */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          height: '10px',
          width: '100%',
        }}
        aria-label="Distribución porcentual de hitos Escrow"
      >
        {milestones.map((m, idx) => {
          const isSettled = m.state === 'SETTLED_90_10' || m.state === 'APPROVED';
          const isDispute = m.state === 'DISPUTE_72H';
          const bg = isDispute
            ? 'var(--accent-danger)'
            : isSettled
              ? 'var(--accent-forest)'
              : idx === 3
                ? 'var(--accent-amber)'
                : idx === 0
                  ? '#131619'
                  : idx === 1
                    ? '#2F4640'
                    : '#5A756E';
          return (
            <div
              key={m.number}
              style={{
                flex: m.weightPct,
                background: bg,
                borderRadius:
                  idx === 0
                    ? '6px 2px 2px 6px'
                    : idx === milestones.length - 1
                      ? '2px 6px 6px 2px'
                      : '2px',
              }}
              title={`Hito ${m.number} (${m.weightPct}%): ${m.title}`}
            />
          );
        })}
      </div>

      <div className="grid-4">
        {milestones.map((m) => {
          const meta = mapStateTone(m.state);
          return (
            <div
              key={m.number}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <span className="font-mono" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                  H{m.number} · {m.weightPct}%
                </span>
                <span
                  className="font-mono"
                  style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-forest)' }}
                >
                  {Math.round(m.amountEur).toLocaleString('es-ES')} €
                </span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.8rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.38,
                }}
              >
                {m.title}
              </p>
              {m.state ? (
                <div style={{ paddingTop: '4px' }}>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
