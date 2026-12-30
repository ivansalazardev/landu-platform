import type { Metadata } from 'next';
import { Panel } from '@/components/Panel';
import '../zona/menu.css';

export const metadata: Metadata = {
  title: 'Panel de retos',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Panel />;
}
