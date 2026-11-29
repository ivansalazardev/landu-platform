import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Newsreader } from 'next/font/google';
import type { ReactNode } from 'react';
import { Footer, Navbar } from '@/components/ui';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Landu — Managed Marketplace B2B de Automatización e IA con Top 3 Auditado',
    template: '%s · Landu',
  },
  description:
    'Transforma un problema operativo difuso en las 3 mejores propuestas técnicas a precio cerrado, auditadas en 7 días, con pagos protegidos en Escrow SEPA por 4 hitos (20/40/30/10).',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <Navbar />
        <div className="landu-shell-body">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
