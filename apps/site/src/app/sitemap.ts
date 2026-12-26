import type { MetadataRoute } from 'next';
import { abiertas, REVISADAS, rutaFicha } from '@/lib/licitaciones';
import { PUBLICAS, SITIO } from '@/lib/seo';

/** Al vencer, una licitación sale del mapa. Su ficha se conserva y lo dice. */
export const revalidate = 600;

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (ruta: string) => new URL(ruta, SITIO).href;
  return [
    ...PUBLICAS.map((ruta) => ({ url: url(ruta) })),
    ...abiertas(new Date()).map((l) => ({ url: url(rutaFicha(l)), lastModified: REVISADAS })),
  ];
}
