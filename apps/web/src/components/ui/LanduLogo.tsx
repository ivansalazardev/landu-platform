import React from 'react';

export interface LanduMarkProps {
  size?: number;
  tone?: 'light' | 'dark' | 'mono';
  className?: string;
}

/**
 * Official Landu "Swiss Ledger" geometric isotipo:
 * Three ascending horizontal bars forming an architectural "L",
 * symbolizing the audited Top 3 shortlist and progressive Escrow milestones.
 */
export function LanduMark({ size = 28, tone = 'light', className }: LanduMarkProps) {
  const baseFill = tone === 'dark' ? '#F7F6F2' : '#131619';
  const topAccentFill =
    tone === 'mono' ? baseFill : tone === 'dark' ? '#34A88B' : '#0F5C4A';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="25" width="28" height="6" rx="1.2" fill={baseFill} />
      <rect x="4" y="16" width="20" height="6" rx="1.2" fill={baseFill} />
      <rect x="4" y="7" width="12" height="6" rx="1.2" fill={topAccentFill} />
    </svg>
  );
}

export interface LanduLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark' | 'mono';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { icon: 22, font: '1.18rem', gap: 8 },
  md: { icon: 28, font: '1.42rem', gap: 10 },
  lg: { icon: 38, font: '1.9rem', gap: 12 },
} as const;

export function LanduLogo({ size = 'md', tone = 'light', showTagline = false }: LanduLogoProps) {
  const dims = SIZE_MAP[size];
  const textColor = tone === 'dark' ? '#F7F6F2' : '#131619';
  const taglineColor = tone === 'dark' ? '#A6B0BA' : '#707984';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${dims.gap}px`,
        lineHeight: 1,
      }}
    >
      <LanduMark size={dims.icon} tone={tone} />
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '2px' }}>
        <span
          className="font-serif"
          style={{
            fontSize: dims.font,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: textColor,
          }}
        >
          landu
        </span>
        {showTagline ? (
          <span
            className="font-mono"
            style={{
              fontSize: '0.62rem',
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: taglineColor,
            }}
          >
            B2B Escrow &amp; Top 3
          </span>
        ) : null}
      </span>
    </span>
  );
}
