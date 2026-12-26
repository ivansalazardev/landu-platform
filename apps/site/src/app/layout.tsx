import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const viewport: Viewport = { themeColor: '#0e4d58' };

export const metadata: Metadata = {
  title: {
    default: 'Landu: ¿qué reto tiene tu empresa sin resolver?',
    template: '%s · Landu',
  },
  description:
    'Calcula lo que cuesta un reto de tu empresa y llévate una hoja con qué tecnología encaja y qué preguntar a un proveedor.',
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
