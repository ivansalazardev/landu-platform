import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Marco } from '@/components/Marco';
import './globals.css';

export const viewport: Viewport = { themeColor: '#0e4d58' };

export const metadata: Metadata = {
  title: {
    default: 'Landu: cuánto os cuesta ese problema de planta',
    template: '%s · Landu',
  },
  description:
    'Calcula lo que cuesta un problema de producción, mantenimiento, calidad o papeleo de planta y llévate una hoja con qué solución encaja y qué preguntar a un proveedor.',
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
        <Marco>{children}</Marco>
      </body>
    </html>
  );
}
