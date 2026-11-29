import React, { type CSSProperties, type ReactNode } from 'react';

export interface CardProps {
  variant?: 'default' | 'subtle' | 'ink';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Card({ variant = 'default', className = '', style, children }: CardProps) {
  const base =
    variant === 'subtle' ? 'card-subtle' : variant === 'ink' ? 'card-ink' : 'card';
  return (
    <div className={`${base} ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  kicker,
  action,
  description,
}: {
  title?: string;
  kicker?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card-header">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {kicker ? <span className="kicker">{kicker}</span> : null}
        {title ? <h3 className="display-h3">{title}</h3> : null}
        {description ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function CardBody({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className="card-body" style={style}>
      {children}
    </div>
  );
}

export function CardFooter({ children }: { children: ReactNode }) {
  return <div className="card-footer">{children}</div>;
}

export function SpecList({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <ul className="spec-list">
      {items.map((item) => (
        <li key={item.label} className="spec-row">
          <span className="spec-row-label">{item.label}</span>
          <span className="spec-row-value">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}
