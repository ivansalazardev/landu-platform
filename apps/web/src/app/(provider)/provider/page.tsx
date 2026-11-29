import type { Metadata } from 'next';
import React from 'react';
import { ProviderPortalClient } from './ProviderPortalClient';

export const metadata: Metadata = {
  title: 'Portal Proveedor',
  description:
    'Dashboard de retos invitados, propuesta estructurada en 9 bloques con detector de paridad tarifaria, feedback de cuartil y liquidaciones Escrow 90%.',
};

export default function ProviderPortalPage() {
  return <ProviderPortalClient />;
}
