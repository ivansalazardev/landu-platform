import type { Metadata } from 'next';
import { Entrar } from '@/components/zona/Entrar';
import '../zona/zona.css';

export const metadata: Metadata = { title: 'Entrar', robots: { index: false, follow: false } };

export default function Page() {
  return <Entrar />;
}
