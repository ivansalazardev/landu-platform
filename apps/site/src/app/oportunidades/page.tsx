import type { Metadata } from 'next';
import { Marco } from '@/components/Marco';
import { Oportunidades } from '@/components/Oportunidades';

export const metadata: Metadata = { title: 'Oportunidades para proveedores' };
/** Se regenera cada 10 minutos para retirar las licitaciones vencidas. */
export const revalidate = 600;

export default function Page() {
  return (
    <Marco>
      <Oportunidades ahora={new Date().toISOString()} />
    </Marco>
  );
}
