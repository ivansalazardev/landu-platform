import type { Metadata } from 'next';
import React from 'react';
import { BriefBuilderClient } from './BriefBuilderClient';

export const metadata: Metadata = {
  title: 'AI Brief Builder',
  description:
    'Estructura tu proyecto de automatización e IA en 15 minutos con pliego estandarizado, Pain Score y calendario Escrow SEPA 20/40/30/10.',
};

export default function BriefBuilderPage() {
  return <BriefBuilderClient />;
}
