import type { Metadata } from 'next';
import React from 'react';
import { AdminMediationClient } from './AdminMediationClient';

export const metadata: Metadata = {
  title: 'Back-Office Operaciones & Mediación',
  description:
    'Consola interna Landu (landu_admin / landu_mediator): bandeja Pain Score, revisión HITL Top 3, mediación de disputas 72h y control de horas Ops <= 7,5h.',
};

export default function AdminMediationPage() {
  return <AdminMediationClient />;
}
