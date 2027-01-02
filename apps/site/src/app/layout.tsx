import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SITIO } from '@/lib/seo';
import './globals.css';

export const viewport: Viewport = { themeColor: '#06181c' };

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: {
    default: 'Landu: proveedores de IA, software y datos para tu empresa',
    template: '%s · Landu',
  },
  description:
    'Cuéntanos el reto de tu empresa. Te ayudamos a definirlo, te presentamos a dos o tres equipos de inteligencia artificial, datos o software y seguimos contigo cuando ya está en marcha.',
  // Por defecto nada se indexa: cada página pública lo pide con `publica()`.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
