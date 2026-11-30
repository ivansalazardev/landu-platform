'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';
import { Button } from './Button';
import { LanduLogo } from './LanduLogo';

const NAV_ITEMS = [
  { href: '/', label: 'Inicio' },
  { href: '/brief-builder', label: 'AI Brief Builder' },
  { href: '/challenges', label: 'Portal Cliente' },
  { href: '/provider', label: 'Portal Proveedor' },
  { href: '/admin', label: 'Mediación Ops' },
  { href: '/calculadora-precios', label: 'Calculadora' },
  { href: '/design-system', label: 'Design System' },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link href="/" style={{ textDecoration: 'none' }} aria-label="Inicio Landu">
          <LanduLogo size="md" tone="light" />
        </Link>

        <nav className="nav-links" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="topbar-actions">
          <Button variant="outline" size="sm" href="/#founding-partner">
            Soy Boutique
          </Button>
          <Button variant="primary" size="sm" href="/brief-builder">
            Estructurar Reto
          </Button>
        </div>
      </div>
    </header>
  );
}
