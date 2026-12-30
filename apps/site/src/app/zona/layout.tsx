import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ZonaPagina } from './ZonaPagina';
import './zona.css';
import './menu.css';

export const metadata: Metadata = { title: 'Tu zona', robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <ZonaPagina />
      {children}
    </>
  );
}
