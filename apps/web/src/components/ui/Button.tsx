import Link from 'next/link';
import React, { type ButtonHTMLAttributes, type ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  href,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const sizeClass = size === 'md' ? '' : `btn-${size}`;
  const classes = `btn btn-${variant} ${sizeClass} ${className}`.trim();

  if (href) {
    return (
      <Link
        href={href}
        id={props.id}
        aria-label={props['aria-label']}
        className={classes}
      >
        {children}
      </Link>
    );
  }

  return (
    <button type={props.type ?? 'button'} className={classes} {...props}>
      {children}
    </button>
  );
}
