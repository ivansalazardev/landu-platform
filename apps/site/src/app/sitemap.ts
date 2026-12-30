import type { MetadataRoute } from 'next';
import { REVISADAS, SELECCION } from '@landu/core';
import { connection } from 'next/server';
import { leerLista, rutaFicha } from '@/lib/licitaciones';
import { PUBLICAS, SITIO } from '@/lib/seo';

/** Solo las que Landu ha explicado. Al vencer, salen del mapa; su ficha se conserva y lo dice. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const ahora = new Date();
  // Si el servicio no responde, el mapa sigue saliendo con lo que la web ya sabe.
  const abiertas = await leerLista(ahora).then(
    (l) => l.abiertas,
    () => SELECCION.filter((s) => new Date(s.cierra) > ahora),
  );
  const url = (ruta: string) => new URL(ruta, SITIO).href;
  return [
    ...PUBLICAS.map((ruta) => ({ url: url(ruta) })),
    ...abiertas.filter((l) => l.encaja).map((l) => ({ url: url(rutaFicha(l)), lastModified: REVISADAS })),
  ];
}
