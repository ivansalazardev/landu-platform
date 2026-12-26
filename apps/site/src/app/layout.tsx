import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const viewport: Viewport = { themeColor: '#06181c' };

export const metadata: Metadata = {
  title: {
    default: 'Landu: especialistas en IA para problemas complejos',
    template: '%s · Landu',
  },
  description:
    'Cuéntanos el reto de tu empresa. Te ayudamos a definirlo, te presentamos a dos o tres equipos de IA y tecnología y seguimos contigo cuando ya está en marcha.',
  // Borrador: fuera de los buscadores hasta que se decida publicarlo.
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
      <body>
        {children}
      </body>
    </html>
  );
}
