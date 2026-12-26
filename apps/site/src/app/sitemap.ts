import type { MetadataRoute } from 'next';
import { abiertas, REVISADAS, rutaFicha } from '@/lib/licitaciones';
import { PUBLICAS, SITIO } from '@/lib/seo';

/** Las licitaciones que vencen salen del mapa; su ficha sigue abierta. */
export const revalidate = 600;

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (ruta: string) => new URL(ruta, SITIO).href;
  return [
    ...PUBLICAS.map((ruta) => ({ url: url(ruta) })),
    ...abiertas(new Date()).map((l) => ({
      url: url(rutaFicha(l)),
      lastModified: l.actualizado > REVISADAS ? l.actualizado : REVISADAS,
    })),
  ];
}
