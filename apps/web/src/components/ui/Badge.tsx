import React, { type ReactNode } from 'react';

export type BadgeTone = 'forest' | 'amber' | 'danger' | 'neutral' | 'ink';

export interface BadgeProps {
  tone?: BadgeTone;
  mono?: boolean;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', mono = false, children }: BadgeProps) {
  return (
    <span className={`badge badge-${tone} ${mono ? 'font-mono' : ''}`.trim()}>
      {children}
    </span>
  );
}
