import type { Metadata } from 'next';
import { Plataforma } from '@/components/zona/Plataforma';
import '../../zona/zona.css';
import '../../zona/menu.css';

export const metadata: Metadata = { title: 'Plataforma', robots: { index: false, follow: false } };

export default function Page() {
  return <Plataforma />;
}
