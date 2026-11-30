import React, { type ReactNode } from 'react';

export type AlertTone = 'forest' | 'amber' | 'danger' | 'neutral';

export function Alert({
  tone = 'neutral',
  title,
  children,
}: {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}) {
  const isDanger = tone === 'danger';
  return (
    <div
      className={`alert alert-${tone}`}
      role={isDanger ? 'alert' : 'status'}
      aria-live={isDanger ? 'assertive' : 'polite'}
    >
      {title ? <strong style={{ fontSize: '0.86rem' }}>{title}</strong> : null}
      <div>{children}</div>
    </div>
  );
}
