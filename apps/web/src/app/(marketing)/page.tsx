import type { Metadata } from 'next';
import React from 'react';
import { DualLandingClient } from './DualLandingClient';
import './landing.css';

export const metadata: Metadata = {
  title: 'Landu — Tu CTO externo de automatización e IA industrial · Top 3 Auditado y Escrow SEPA',
  description:
    'Landu transforma un problema operativo difuso en las 3 mejores propuestas técnicas a precio cerrado en 5 días hábiles, con pagos protegidos en Escrow SEPA por 4 hitos (20/40/30/10).',
};

export default function MarketingHomePage() {
  return <DualLandingClient />;
}
