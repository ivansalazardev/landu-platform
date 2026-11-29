import type { Metadata } from 'next';
import React from 'react';
import { ClientPortalClient } from './ClientPortalClient';

export const metadata: Metadata = {
  title: 'Portal Cliente · Top 3 & Escrow',
  description:
    'Compara tus 3 propuestas técnicas auditadas (rúbrica 100 pts), firma el SOW eIDAS, fondea el vIBAN SEPA y aprueba hitos con garantía Landu.',
};

export default function ClientChallengesPage() {
  return <ClientPortalClient />;
}
