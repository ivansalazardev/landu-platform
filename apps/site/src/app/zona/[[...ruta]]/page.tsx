'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Zona } from '@/components/zona/Zona';
import { zonaApi } from '@/lib/zona-api';

export default function Page() {
  const ruta = usePathname().replace(/^\/zona\/?/, '');
  const router = useRouter();
  return <Zona api={zonaApi} ruta={ruta} ir={(r) => router.push(`/zona/${r}`)} />;
}
