import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Landu — Managed Marketplace B2B de Automatización e IA',
  description:
    'De problema operativo difuso a las 3 mejores propuestas técnicas a precio cerrado, auditadas en 7 días con pagos protegidos en Escrow SEPA.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
