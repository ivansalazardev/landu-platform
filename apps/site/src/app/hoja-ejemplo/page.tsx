import type { Metadata } from 'next';
import { HojaEjemplo } from '@/components/HojaEjemplo';

export const metadata: Metadata = { title: 'Hoja de ejemplo' };

export default function Page() {
  return <HojaEjemplo />;
}
