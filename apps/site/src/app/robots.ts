import type { MetadataRoute } from 'next';
import { SITIO } from '@/lib/seo';

/** No se bloquea nada: lo privado lleva `noindex`, y un buscador bloqueado no llegaría a leerlo. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITIO}/sitemap.xml` };
}
