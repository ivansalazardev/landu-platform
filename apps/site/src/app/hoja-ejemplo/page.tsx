import type { Metadata } from 'next';
import { HojaEjemplo } from '@/components/HojaEjemplo';
import { Marco } from '@/components/Marco';

export const metadata: Metadata = { title: 'Hoja de ejemplo' };

export default function Page() {
  return (
    <Marco>
      <HojaEjemplo />
    </Marco>
  );
}
