import type { Metadata } from 'next';
import { Conectar } from '@/components/zona/Conectar';
import '../zona/zona.css';

export const metadata: Metadata = { title: 'Conectar con Landu', robots: { index: false, follow: false } };

export default function Page() {
  return <Conectar />;
}
