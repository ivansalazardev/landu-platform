import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VERSIONES } from '@/components/condiciones/versiones';

// En buscadores solo está la que se encuentra en vigor, en `/condiciones`.
export const metadata: Metadata = { title: 'Condiciones de uso', robots: { index: false, follow: false } };

/** La dirección fija de cada versión: la que se manda a quien la acepta. */
export default async function Page({ params }: { params: Promise<{ dia: string }> }) {
  const { dia } = await params;
  return Object.hasOwn(VERSIONES, dia) ? VERSIONES[dia]!() : notFound();
}
