import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Footer, Navbar } from '@/components/ui';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#faf9f7',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://landu.es'),
  title: {
    default: 'Landu — Managed Marketplace B2B de Automatización e IA con Top 3 Auditado',
    template: '%s · Landu',
  },
  description:
    'Transforma un problema operativo difuso en las 3 mejores propuestas técnicas a precio cerrado, auditadas en 7 días, con pagos protegidos en Escrow SEPA por 4 hitos (20/40/30/10).',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>
        <Navbar />
        <div className="landu-shell-body">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
