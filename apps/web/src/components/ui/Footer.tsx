import Link from 'next/link';
import React from 'react';
import { LanduLogo } from './LanduLogo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <LanduLogo size="sm" tone="light" showTagline />
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-muted)', maxWidth: '420px' }}>
            Infraestructura 100 % UE (Frankfurt · Zero Data Retention IA). Custodia Escrow SEPA
            mediante Entidad de Dinero Electrónico regulada · VeriFactu Ready.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            fontSize: '0.82rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <Link href="/design-system" style={{ textDecoration: 'none' }}>
            Design System
          </Link>
          <Link href="/brief-builder" style={{ textDecoration: 'none' }}>
            AI Brief Builder
          </Link>
          <Link href="/challenges" style={{ textDecoration: 'none' }}>
            Comparador Top 3
          </Link>
          <Link href="/calculadora-precios" style={{ textDecoration: 'none' }}>
            Benchmarking Precios
          </Link>
        </div>
      </div>
    </footer>
  );
}
