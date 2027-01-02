import type { Metadata } from 'next';
import { rutaSolucion, SOLUCIONES } from './soluciones';

/** Dirección de la web, sin barra final. En local, la de `pnpm dev`. */
export const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100';
/** Mientras no sea `true`, ninguna página se indexa: borradores y entornos de prueba. */
const PUBLICADA = process.env.NEXT_PUBLIC_WEB_PUBLICADA === 'true';

/** Páginas públicas del mapa. Las que nacen de datos, como cada licitación, se añaden en `sitemap.ts`. */
export const PUBLICAS = [
  '/',
  '/soluciones',
  ...SOLUCIONES.map(rutaSolucion),
  '/hoja-ejemplo',
  '/licitaciones',
  '/proveedores',
  '/aviso-legal',
  '/privacidad',
  '/condiciones',
];

export function publica(p: { ruta: string; titulo: string; descripcion: string }): Metadata {
  return {
    title: { absolute: p.titulo },
    description: p.descripcion,
    alternates: { canonical: p.ruta },
    robots: PUBLICADA ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title: p.titulo,
      description: p.descripcion,
      url: p.ruta,
      siteName: 'Landu',
      locale: 'es_ES',
      type: 'website',
      images: [{ url: '/compartir.jpg', width: 1200, height: 630, alt: 'Landu: IA, software y datos para tu empresa' }],
    },
    twitter: { card: 'summary_large_image' },
  };
}
