import { CONDICIONES_VERSION } from '@landu/contracts';
import { VERSIONES } from '@/components/condiciones/versiones';
import { publica } from '@/lib/seo';

export const metadata = publica({
  ruta: '/condiciones',
  titulo: 'Condiciones de uso de Landu para empresas y proveedores',
  descripcion:
    'Cómo funciona Landu como intermediario: retos, propuestas, acuerdos, pagos directos entre las partes, incidencias, comisión y responsabilidad.',
});

export default function Page() {
  return VERSIONES[CONDICIONES_VERSION]!();
}
