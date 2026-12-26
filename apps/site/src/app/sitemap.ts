import type { MetadataRoute } from 'next';
import { REVISADAS } from '@landu/core';
import { connection } from 'next/server';
import { leerLista, rutaFicha } from '@/lib/licitaciones';
import { PUBLICAS, SITIO } from '@/lib/seo';

/** Solo las que Landu ha explicado. Al vencer, salen del mapa; su ficha se conserva y lo dice. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { abiertas } = await leerLista();
  const url = (ruta: string) => new URL(ruta, SITIO).href;
  return [
    ...PUBLICAS.map((ruta) => ({ url: url(ruta) })),
    ...abiertas.filter((l) => l.encaja).map((l) => ({ url: url(rutaFicha(l)), lastModified: REVISADAS })),
  ];
}
