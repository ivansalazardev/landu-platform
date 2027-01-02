import type { Metadata } from 'next';
import { InfoDatos } from '@/components/InfoDatos';
import { Registro } from '@/components/zona/Registro';
import '../zona/zona.css';

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false, follow: false } };

export default function Page() {
  return <Registro infoDatos={<InfoDatos para="crear tu cuenta y revisarla" />} />;
}
