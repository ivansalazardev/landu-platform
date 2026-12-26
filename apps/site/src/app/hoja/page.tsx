import type { Metadata } from 'next';
import { HojaCliente } from '@/components/HojaCliente';
import { Marco } from '@/components/Marco';

export const metadata: Metadata = {
  title: 'Vuestra hoja',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Marco>
      <HojaCliente />
    </Marco>
  );
}
