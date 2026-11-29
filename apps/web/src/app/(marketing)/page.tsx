import type { Metadata } from 'next';
import React from 'react';
import { DualLandingClient } from './DualLandingClient';

export const metadata: Metadata = {
  title: 'Landu — Managed Marketplace B2B de Automatización e IA con Top 3 Auditado',
  description:
    'De problema operativo difuso a las 3 mejores propuestas técnicas a precio cerrado, auditadas en 7 días, con pagos protegidos en Escrow SEPA por 4 hitos (20/40/30/10).',
};

export default function MarketingHomePage() {
  return <DualLandingClient />;
}
