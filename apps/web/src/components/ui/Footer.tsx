import Link from 'next/link';
import React from 'react';
import { LanduLogo } from './LanduLogo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div className="site-footer-brand">
          <LanduLogo size="sm" tone="light" showTagline />
          <p className="site-footer-note">
            Infraestructura 100{'\u00A0'}% UE (Frankfurt · Zero Data Retention IA). Custodia Escrow
            SEPA mediante Entidad de Dinero Electrónico regulada · VeriFactu Ready.
          </p>
        </div>

        <nav className="site-footer-links" aria-label="Enlaces de pie de página">
          <Link href="/brief-builder" className="site-footer-link">
            AI Brief Builder
          </Link>
          <Link href="/challenges" className="site-footer-link">
            Comparador Top 3
          </Link>
          <Link href="/provider" className="site-footer-link">
            Portal Proveedor
          </Link>
          <Link href="/calculadora-precios" className="site-footer-link">
            Benchmarking Precios
          </Link>
          <Link href="/admin" className="site-footer-link">
            Mediación Ops
          </Link>
          <Link href="/design-system" className="site-footer-link">
            Design System
          </Link>
        </nav>
      </div>
    </footer>
  );
}
