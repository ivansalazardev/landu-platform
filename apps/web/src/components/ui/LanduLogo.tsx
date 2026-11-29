import React from 'react';

export interface LanduMarkProps {
  size?: number;
  tone?: 'light' | 'dark' | 'color' | 'color-dark' | 'mono';
  className?: string;
}

/**
 * Official Landu "Prism Triad" geometric isotipo (Propuesta 4):
 * Four parallel faceted polygons joined on a 45° miter seam forming an architectural "L",
 * symbolizing Landu's technical funnel into the audited Top 3 and progressive Escrow milestones.
 */
export function LanduMark({ size = 28, tone = 'light', className }: LanduMarkProps) {
  let verticalFill = '#111315';
  let horizontalFill = '#111315';

  if (tone === 'dark') {
    verticalFill = '#FAF9F7';
    horizontalFill = '#FAF9F7';
  } else if (tone === 'color') {
    verticalFill = '#0E4D58';
    horizontalFill = '#1F8A70';
  } else if (tone === 'color-dark') {
    verticalFill = '#187A8A';
    horizontalFill = '#2BB594';
  } else if (tone === 'mono') {
    verticalFill = '#111315';
    horizontalFill = '#111315';
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <polygon points="42,74.94 70,51.98 70,180 42,208" fill={verticalFill} />
      <polygon points="81,42.96 109,20 109,141 81,169" fill={verticalFill} />
      <polygon points="117.6,148 202,148 186.32,176 89.6,176" fill={horizontalFill} />
      <polygon points="78.6,187 180.16,187 164.48,215 50.6,215" fill={horizontalFill} />
    </svg>
  );
}

/**
 * Pure-vector outlined C4 Wordmark ("Landu" in Outfit SemiBold + Custom Prism-L).
 * Zero webfont flash; pixel-identical to the official print & Drive SVG brand kit.
 */
function LanduWordmarkSvg({ height, fill }: { height: number; fill: string }) {
  const width = Math.round(height * (352 / 106));
  return (
    <svg
      width={width}
      height={height}
      viewBox="38 38 354 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Landu"
    >
      <g fill={fill}>
        <path
          d="M57.5,641.5 L189.0,723.0 L189.0,126.2 L340.2,126.2 L269.5,0.0 L57.5,0.0 Z"
          transform="translate(31.73, 143.24) scale(0.143845, -0.143845)"
        />
        <path
          d="M259.5 -10Q193.5 -10 140.875 23.0Q88.25 56 57.875 112.75Q27.5 169.5 27.5 240.75Q27.5 312.75 57.875 369.625Q88.25 426.5 140.875 459.75Q193.5 493 259.5 493Q311.5 493 352.5 471.75Q393.5 450.5 418.375 413.25Q443.25 376 445 328.5V154.5Q443.25 107 418.75 69.75Q394.25 32.5 352.875 11.25Q311.5 -10 259.5 -10ZM284 111Q339 111 372.75 147.625Q406.5 184.25 406.5 241.5Q406.5 280 391.25 309.375Q376 338.75 348.5 355.375Q321 372 284.25 372Q248.25 372 220.75 355.375Q193.25 338.75 177.375 309.25Q161.5 279.75 161.5 241.5Q161.5 203.25 177.25 173.75Q193 144.25 220.625 127.625Q248.25 111 284 111ZM399.75 0V129.75L420.75 247.5L399.75 364.25V483H530V0Z"
          transform="translate(79.46, 143.24) scale(0.143845, -0.143845)"
        />
        <path
          d="M382.5 0V276.75Q382.5 320 355.5 347.125Q328.5 374.25 286.43367346938777 374.25Q257.80867346938777 374.25 235.77933673469389 362.0Q213.75 349.75 201.375 327.625Q189 305.5 189 276.75L137.75 303.25Q137.75 359.5 162.375 402.125Q187 444.75 230.4219543147208 468.875Q273.8439086294416 493 328.7969543147208 493Q382.25 493 424.125 466.5Q466 440 490.0 397.25Q514 354.5 514 306V0ZM57.5 0V483H189V0Z"
          transform="translate(161.45, 143.24) scale(0.143845, -0.143845)"
        />
        <path
          d="M261.5 -10Q194.5 -10 141.53911042944785 22.980263157894736Q88.5782208588957 55.96052631578947 58.03911042944785 112.73026315789474Q27.5 169.5 27.5 240.90853658536585Q27.5 313.0914634146341 58.0 369.79573170731703Q88.5 426.5 141.35576923076923 459.75Q194.21153846153845 493 261.5 493Q313.75 493 355.375 471.75Q397 450.5 422.625 413.25Q448.25 376 450 328.5V157Q448.25 109.5 423.0 71.625Q397.75 33.75 355.75 11.875Q313.75 -10 261.5 -10ZM284 111Q321 111 348.28952205882354 127.62332214765101Q375.5790441176471 144.24664429530202 391.03952205882354 173.623322147651Q406.5 203 406.5 241.5Q406.5 280.29009433962267 391.0923913043478 309.4492924528302Q375.6847826086956 338.60849056603774 348.3423913043478 355.3042452830189Q321 372 284.625 372Q248.25 372 220.8080985915493 355.2381516587678Q193.3661971830986 338.47630331753555 177.4330985915493 309.07582938388623Q161.5 279.67535545023696 161.5 241.5Q161.5 203.25 177.189039408867 173.78Q192.87807881773398 144.31 220.74137931034483 127.655Q248.60467980295567 111 284 111ZM530 0H399.75V129.75L420.75 247.5L398.5 364.25V723H530Z"
          transform="translate(239.70, 143.24) scale(0.143845, -0.143845)"
        />
        <path
          d="M263.75 -10.5Q200.29676258992805 -10.5 150.64838129496403 16.75Q101 44 73.125 92.00954653937947Q45.25 140.01909307875894 45.25 202.759502881425V483H176.75V206Q176.75 175.96142857142857 186.96875 154.65214285714285Q197.1875 133.34285714285716 216.96394230769232 121.92142857142858Q236.7403846153846 110.5 263.99568965517244 110.5Q305 110.5 327.75 135.515Q350.5 160.53 350.5 206V483H482V202.75Q482 139.25 454.25 91.25Q426.5 43.25 377.32374100719426 16.375Q328.1474820143885 -10.5 263.75 -10.5Z"
          transform="translate(321.70, 143.24) scale(0.143845, -0.143845)"
        />
      </g>
    </svg>
  );
}

export interface LanduLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark' | 'color' | 'color-dark' | 'mono';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { icon: 24, wordH: 18, gap: 7 },
  md: { icon: 30, wordH: 22, gap: 9 },
  lg: { icon: 42, wordH: 30, gap: 12 },
} as const;

export function LanduLogo({ size = 'md', tone = 'light', showTagline = false }: LanduLogoProps) {
  const dims = SIZE_MAP[size];
  const isDarkSurface = tone === 'dark' || tone === 'color-dark';
  const textColor = isDarkSurface ? '#FAF9F7' : '#111315';
  const taglineColor = isDarkSurface ? '#9BA3AA' : '#5E666E';
  const markTone = tone === 'light' ? 'color' : tone === 'dark' ? 'color-dark' : tone;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${dims.gap}px`,
        lineHeight: 1,
      }}
    >
      <LanduMark size={dims.icon} tone={markTone} />
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '3px' }}>
        <LanduWordmarkSvg height={dims.wordH} fill={textColor} />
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
            AI · Automation · Escrow
          </span>
        ) : null}
      </span>
    </span>
  );
}
