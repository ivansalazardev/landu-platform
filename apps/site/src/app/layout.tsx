import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SITIO } from '@/lib/seo';
// Los tipos de letra salen de la propia web: pedirlos a otra daría a esa otra la dirección IP de quien nos visita.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/outfit/latin-600.css';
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
      <body>{children}</body>
    </html>
  );
}
