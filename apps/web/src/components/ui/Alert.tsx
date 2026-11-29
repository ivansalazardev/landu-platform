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
  return (
    <div className={`alert alert-${tone}`} role="status">
      {title ? <strong style={{ fontSize: '0.86rem' }}>{title}</strong> : null}
      <div>{children}</div>
    </div>
  );
}
