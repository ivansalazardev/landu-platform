import type { Metadata } from 'next';
import { AbrirPlan } from '@/components/AbrirPlan';
import { Marco } from '@/components/Marco';

export const metadata: Metadata = { title: 'Tu plan', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Marco>
      <AbrirPlan />
    </Marco>
  );
}
