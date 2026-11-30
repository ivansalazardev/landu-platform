'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { Button } from './Button';
import { LanduLogo } from './LanduLogo';

const PRIMARY_NAV_ITEMS = [
  { href: '/brief-builder', label: 'AI Brief Builder' },
  { href: '/challenges', label: 'Comparador Top 3' },
  { href: '/provider', label: 'Proveedores' },
  { href: '/calculadora-precios', label: 'Calculadora' },
];

const SECONDARY_NAV_ITEMS = [
  { href: '/admin', label: 'Mediación Ops' },
  { href: '/design-system', label: 'Design System' },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  function isRouteActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link href="/" className="topbar-brand" aria-label="Inicio Landu">
          <LanduLogo size="md" tone="light" />
        </Link>

        <nav className="nav-links" aria-label="Navegación principal">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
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
          <Button
            variant="outline"
            size="sm"
            href="/#founding-partner"
            className="topbar-btn-secondary"
          >
            Soy Boutique
          </Button>
          <Button variant="primary" size="sm" href="/brief-builder" className="topbar-btn-primary">
            Estructurar Reto
          </Button>
          <button
            type="button"
            className="topbar-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="mobile-nav-drawer" className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            <nav className="mobile-drawer-group" aria-label="Navegación móvil">
              <Link
                href="/"
                className={`mobile-drawer-link ${pathname === '/' ? 'active' : ''}`}
                aria-current={pathname === '/' ? 'page' : undefined}
              >
                Inicio
              </Link>
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`mobile-drawer-link ${active ? 'active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mobile-drawer-secondary">
              <span className="mobile-drawer-kicker">Operaciones y Marca</span>
              <div className="mobile-drawer-sublinks">
                {SECONDARY_NAV_ITEMS.map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`mobile-drawer-link ${active ? 'active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mobile-drawer-actions">
              <Button variant="outline" href="/#founding-partner">
                Soy Boutique
              </Button>
              <Button variant="primary" href="/brief-builder">
                Estructurar Reto
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
