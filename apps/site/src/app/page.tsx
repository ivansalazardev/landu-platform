import { DatosEstructurados } from '@/components/DatosEstructurados';
import { InfoDatos } from '@/components/InfoDatos';
import { Inicio } from '@/components/Inicio';
import { Marco } from '@/components/Marco';
import { publica, SITIO } from '@/lib/seo';

export const metadata = publica({
  ruta: '/',
  titulo: 'Landu: proveedores de IA, software y datos para tu empresa',
  descripcion:
    'Cuéntanos tu reto tecnológico. Te ayudamos a definirlo, te presentamos a dos o tres proveedores y seguimos contigo tras firmar. Landu no te cobra comisión.',
});

/** El nombre de la web en los buscadores sale de `WebSite`, y solo lo leen en la portada. */
const LANDU = {
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITIO}/#web`, name: 'Landu', url: `${SITIO}/`, inLanguage: 'es-ES' },
    {
      '@type': 'Organization',
      '@id': `${SITIO}/#landu`,
      name: 'Landu',
      url: `${SITIO}/`,
      logo: `${SITIO}/logo.png`,
      description:
        'Intermediario entre empresas con un reto tecnológico y los proveedores que pueden resolverlo, en toda España.',
      areaServed: { '@type': 'Country', name: 'España' },
    },
  ],
};

export default function Page() {
  return (
    <Marco>
      <DatosEstructurados datos={LANDU} />
      <Inicio infoDatos={<InfoDatos para="responder a tu reto y preparar tu hoja" />} />
    </Marco>
  );
}
