import { DatosEstructurados } from '@/components/DatosEstructurados';
import { InfoDatos } from '@/components/InfoDatos';
import { Inicio } from '@/components/Inicio';
import { Marco } from '@/components/Marco';
import { publica, SITIO } from '@/lib/seo';

export const metadata = publica({
  ruta: '/',
  titulo: 'Landu: especialistas para los retos de tu empresa',
  descripcion:
    'Cuéntanos el reto de tu empresa. Te ayudamos a definirlo, te presentamos a dos o tres equipos y seguimos contigo cuando ya está en marcha.',
});

export default function Page() {
  return (
    <Marco>
      <DatosEstructurados datos={{ '@type': 'Organization', name: 'Landu', url: SITIO }} />
      <Inicio infoDatos={<InfoDatos para="responder a tu reto y preparar tu hoja" />} />
    </Marco>
  );
}
