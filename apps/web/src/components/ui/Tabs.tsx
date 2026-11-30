'use client';

import React, { useRef } from 'react';

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'Opciones',
  idPrefix,
  controlsPrefix,
}: {
  options: Array<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  idPrefix?: string;
  controlsPrefix?: string;
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % options.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + options.length) % options.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = options.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const target = options[nextIndex];
      if (target) {
        onChange(target.value);
        buttonRefs.current[nextIndex]?.focus();
      }
    }
  }

  return (
    <div className="tabs-bar" role="tablist" aria-label={ariaLabel}>
      {options.map((opt, index) => {
        const isSelected = value === opt.value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            id={idPrefix ? `${idPrefix}-${opt.value}` : undefined}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={controlsPrefix ? `${controlsPrefix}-${opt.value}` : undefined}
            tabIndex={isSelected ? 0 : -1}
            className={`tab-btn ${isSelected ? 'active' : ''}`}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
