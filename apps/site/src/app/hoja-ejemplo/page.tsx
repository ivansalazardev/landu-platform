import { DatosEstructurados } from '@/components/DatosEstructurados';
import { HojaEjemplo } from '@/components/HojaEjemplo';
import { Marco } from '@/components/Marco';
import { publica } from '@/lib/seo';

export const metadata = publica({
  ruta: '/hoja-ejemplo',
  titulo: 'Hoja de ejemplo: cuánto cuesta un reto y qué pedir · Landu',
  descripcion:
    'Ejemplo inventado de la hoja que prepara Landu: qué cuesta el problema al año, qué soluciones comparar y qué preguntar a cada proveedor.',
});

export default function Page() {
  return (
    <Marco>
      <DatosEstructurados datos={{ '@type': 'WebPage', name: 'Así es la hoja que recibes' }} />
      <HojaEjemplo />
    </Marco>
  );
}
