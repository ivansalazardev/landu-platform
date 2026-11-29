'use client';

import React, { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  MilestoneStepper,
  RubricBar,
  SpecList,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';

interface Top3Candidate {
  id: string;
  rank: number;
  label: string;
  city: string;
  badge: string;
  priceEur: number;
  runCostEur: number;
  weeks: number;
  warrantyWeeks: number;
  impliedRate: number;
  declaredRate: number;
  totalScore: number;
  breakdown: {
    technicalFit: number;
    bayesianHistory: number;
    netViability: number;
    clarityAndRisk: number;
  };
  verdict: string;
  honestRisk: string;
  traceId: string;
}

const TOP3_FINALISTS: Top3Candidate[] = [
  {
    id: '66666666-6666-4666-8666-666666666601',
    rank: 1,
    label: 'Candidato A — Kinetix Ops Lab',
    city: 'Madrid · 14 ingenieros (72% Senior)',
    badge: 'Mejor Equilibrio Técnico-Riesgo',
    priceEur: 26_000,
    runCostEur: 190,
    weeks: 8,
    warrantyWeeks: 8,
    impliedRate: 73.2,
    declaredRate: 73,
    totalScore: 91.5,
    breakdown: { technicalFit: 33.0, bayesianHistory: 22.5, netViability: 22.5, clarityAndRisk: 13.5 },
    verdict:
      'Única boutique con 2 casos verificados idénticos en pedidos PDF hacia SAP Business One. Desglose granular de horas y plan B sólido si Service Layer requiere capa puente.',
    honestRisk:
      'Su Tech Lead principal tiene 20 % de dedicación compartida la semana 1; queda blindado por contrato al 40 % desde la semana 2.',
    traceId: 'lf_trace_91a8f0c2',
  },
  {
    id: '66666666-6666-4666-8666-666666666602',
    rank: 2,
    label: 'Candidato B — Nexo Industrial AI',
    city: 'Bilbao · 19 ingenieros (65% Senior)',
    badge: 'Entrega Más Rápida (-1 sem.)',
    priceEur: 28_500,
    runCostEur: 240,
    weeks: 7,
    warrantyWeeks: 6,
    impliedRate: 78.1,
    declaredRate: 78,
    totalScore: 86.0,
    breakdown: { technicalFit: 31.0, bayesianHistory: 21.0, netViability: 21.0, clarityAndRisk: 13.0 },
    verdict:
      'Recorta una semana el tiempo a producción gracias a conectores industriales pre-construidos ya auditados en clientes manufactureros.',
    honestRisk:
      'Precio un 9,6 % superior al candidato A y coste recurrente mensual más alto (+50 €/mes) por licencia de conector propio.',
    traceId: 'lf_trace_74d2c9e1',
  },
  {
    id: '66666666-6666-4666-8666-666666666603',
    rank: 3,
    label: 'Candidato C — Vértice Datos B2B',
    city: 'Valencia · 9 ingenieros (58% Senior)',
    badge: 'Opción Más Económica',
    priceEur: 22_500,
    runCostEur: 135,
    weeks: 9,
    warrantyWeeks: 4,
    impliedRate: 64.3,
    declaredRate: 64,
    totalScore: 81.5,
    breakdown: { technicalFit: 27.5, bayesianHistory: 19.5, netViability: 22.5, clarityAndRisk: 12.0 },
    verdict:
      'Excelente ROI inicial y menor run cost mensual post-entrega. Muy adecuada si el alcance se mantiene estrictamente en los Must-Haves.',
    honestRisk:
      'Garantía en el mínimo exigido (4 semanas) y menor holgura frente a integraciones on-premise complejas sin documentación previa.',
    traceId: 'lf_trace_50b1e4a9',
  },
];

const CHALLENGE_ID = '44444444-4444-4444-8444-444444444441';

export function ClientPortalClient() {
  const [selected, setSelected] = useState<Top3Candidate>(TOP3_FINALISTS[0]!);
  const [sowSigned, setSowSigned] = useState(false);
  const [sepaViban, setSepaViban] = useState<string>('IE29STPE990360A42B1001');
  const [h1State, setH1State] = useState<
    'PENDING_FUNDING' | 'ESCROW_FUNDED' | 'DELIVERED_REVIEW' | 'SETTLED_90_10' | 'DISPUTE_72H'
  >('PENDING_FUNDING');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeBox, setShowDisputeBox] = useState(false);
  const [activityLog, setActivityLog] = useState<string[]>([
    'Top 3 auditado y aprobado por revisor experto Landu (HITL) en 6 días naturales.',
  ]);

  const h1Amount = Math.round(selected.priceEur * 0.2);
  const h1NetTransfer = Math.max(0, h1Amount - 300);

  const milestones = [
    { number: 1, weightPct: 20, title: 'Arquitectura, accesos ERP y prototipo', amountEur: h1Amount, state: h1State },
    { number: 2, weightPct: 40, title: 'Núcleo funcional IA en staging UE', amountEur: Math.round(selected.priceEur * 0.4), state: 'PENDING_FUNDING' },
    { number: 3, weightPct: 30, title: 'Integración E2E, UAT y KPIs binarios', amountEur: Math.round(selected.priceEur * 0.3), state: 'PENDING_FUNDING' },
    { number: 4, weightPct: 10, title: 'Producción 15d estable y garantía', amountEur: Math.round(selected.priceEur * 0.1), state: 'PENDING_FUNDING' },
  ];

  async function handleSignSow() {
    try {
      const res = await landuApi.signSowContract({
        challengeId: CHALLENGE_ID,
        winningProposalId: selected.id,
        signerRole: 'client',
        signerEmail: 'coo@empresa-cliente.es',
      });
      if (res.sepaVirtualIban) setSepaViban(res.sepaVirtualIban);
    } catch {
      // Deterministic sandbox vIBAN fallback
    }
    setSowSigned(true);
    setActivityLog((prev) => [
      `MSA/SOW bilateral firmado con ${selected.label} (eIDAS · SHA-256 archivado). Activado vIBAN SEPA Hito 1.`,
      ...prev,
    ]);
  }

  function handleSimulateSepaFundedAndDelivered() {
    setH1State('DELIVERED_REVIEW');
    setActivityLog((prev) => [
      `Transferencia SEPA de ${h1NetTransfer.toLocaleString('es-ES')} € (+ 300 € depósito aplicado) conciliada en Escrow. Proveedor entregó evidencias Hito 1 -> DELIVERED_REVIEW (5 días hábiles activos).`,
      ...prev,
    ]);
  }

  async function handleApproveMilestone1() {
    setH1State('SETTLED_90_10');
    setShowDisputeBox(false);
    const providerNet = Math.round(h1Amount * 0.9);
    const landuFee = h1Amount - providerNet;
    setActivityLog((prev) => [
      `Hito 1 APROBADO -> SETTLED_90_10. Asiento partida doble suma=0: ${providerNet.toLocaleString('es-ES')} € al proveedor (90%) + ${landuFee.toLocaleString('es-ES')} € factura VeriFactu Landu (10%).`,
      ...prev,
    ]);
    try {
      await landuApi.executeMilestoneAction({
        milestoneId: '55555555-5555-4555-8555-555555555501',
        action: 'APPROVE',
      });
    } catch {
      // optimistic UI update complete
    }
  }

  async function handleOpenDispute72h() {
    if (disputeReason.trim().length < 8) return;
    setH1State('DISPUTE_72H');
    setShowDisputeBox(false);
    setActivityLog((prev) => [
      `Incidencia objetiva abierta -> DISPUTE_72H (temporizador Silencio Positivo 5d cancelado inmediatamente). Arquitecto mediador Landu asignado (< 72 h): "${disputeReason.trim()}"`,
      ...prev,
    ]);
  }

  return (
    <main className="container">
      <section className="section-tight">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div>
            <span className="kicker">Portal Cliente · Reto LND-2026-042 · HITL Aprobado</span>
            <h1 className="display-h2" style={{ marginTop: '6px' }}>
              Comparador Top 3 Auditado, Firma SOW y Escrow SEPA
            </h1>
          </div>
          <Badge tone="forest" mono>
            5 propuestas evaluadas · 1 KO descartada · Top 3 listo
          </Badge>
        </div>

        {/* TOP 3 HOMOGENEOUS COMPARISON CARDS */}
        <div className="grid-3" style={{ marginBottom: '28px' }}>
          {TOP3_FINALISTS.map((cand) => {
            const isSelected = selected.id === cand.id;
            return (
              <Card
                key={cand.id}
                style={{
                  borderColor: isSelected ? 'var(--accent-forest)' : undefined,
                  boxShadow: isSelected ? 'var(--shadow-elevated)' : undefined,
                }}
              >
                <CardHeader
                  kicker={`RANK #${cand.rank} · ${cand.badge}`}
                  title={cand.label}
                  description={cand.city}
                  action={
                    <Badge tone={cand.rank === 1 ? 'forest' : 'ink'} mono>
                      {cand.totalScore.toFixed(1)}/100
                    </Badge>
                  }
                />
                <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <SpecList
                    items={[
                      {
                        label: 'Precio cerrado',
                        value: (
                          <span className="font-mono" style={{ color: 'var(--accent-forest)' }}>
                            {cand.priceEur.toLocaleString('es-ES')} €
                          </span>
                        ),
                      },
                      { label: 'Run Cost estimado', value: `${cand.runCostEur} €/mes` },
                      { label: 'Plazo / Garantía', value: `${cand.weeks} sem. · ${cand.warrantyWeeks} sem. gar.` },
                      { label: 'Paridad tarifaria', value: `${cand.impliedRate} €/h (base ${cand.declaredRate} €/h)` },
                    ]}
                  />

                  <RubricBar breakdown={cand.breakdown} compact />

                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>Veredicto IA + CTO:</strong>{' '}
                    {cand.verdict}
                  </div>

                  <Alert tone="amber" title="Riesgo honesto a vigilar">
                    {cand.honestRisk}
                  </Alert>
                </CardBody>
                <CardFooter>
                  <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                    {cand.traceId}
                  </span>
                  <Button
                    size="sm"
                    variant={isSelected ? 'primary' : 'outline'}
                    onClick={() => {
                      setSelected(cand);
                      setSowSigned(false);
                      setH1State('PENDING_FUNDING');
                    }}
                  >
                    {isSelected ? 'Candidato Elegido ✓' : 'Seleccionar'}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* ADJUDICATION, EIDAS SOW, SEPA VIBAN & MILESTONE APPROVAL */}
        <Card>
          <CardHeader
            kicker={`Adjudicación y Custodia · ${selected.label}`}
            title="Firma SOW eIDAS, Instrucciones SEPA vIBAN y Aprobación de Hitos"
            action={
              <Badge tone={h1State === 'SETTLED_90_10' ? 'forest' : h1State === 'DISPUTE_72H' ? 'danger' : 'amber'} mono>
                Hito 1: {h1State}
              </Badge>
            }
          />
          <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <MilestoneStepper milestones={milestones} totalEur={selected.priceEur} />

            <div className="grid-2">
              <div className="card-subtle" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <span className="kicker">Paso 1 · Contrato Bilateral &amp; Fondeo Hito 1</span>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  Hito 1 (20%): <strong>{h1Amount.toLocaleString('es-ES')} €</strong> menos{' '}
                  <strong>300 €</strong> depósito reembolsable aplicado ={' '}
                  <strong className="font-mono">{h1NetTransfer.toLocaleString('es-ES')} €</strong>{' '}
                  transferencia SEPA neta.
                </p>

                {!sowSigned ? (
                  <Button variant="dark" onClick={handleSignSow}>
                    1. Adjudicar y Firmar MSA/SOW (eIDAS) →
                  </Button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <Alert tone="forest" title="SOW Ejecutado — Instrucciones SEPA vIBAN Segregado">
                      IBAN Virtual: <strong className="font-mono">{sepaViban}</strong>
                      <br />
                      Referencia: <strong className="font-mono">LANDU-LND042-H1</strong> · Importe neto:{' '}
                      <strong className="font-mono">{h1NetTransfer.toLocaleString('es-ES')} €</strong>
                    </Alert>
                    {h1State === 'PENDING_FUNDING' ? (
                      <Button variant="outline" onClick={handleSimulateSepaFundedAndDelivered}>
                        2. Confirmar Transferencia SEPA &amp; Recibir Entrega Hito 1
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="card-subtle" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <span className="kicker">Paso 2 · Revisión de Entregable (Silencio Positivo 5d)</span>
                {h1State === 'DELIVERED_REVIEW' ? (
                  <>
                    <Alert tone="amber" title="Cuenta atrás activa: 4 días hábiles, 18 h restantes">
                      Evidencia recibida: documento de arquitectura SAP B1 + acceso sandbox verificado.
                      Si no abres incidencia objetiva en 5 días hábiles, el pago se libera automáticamente.
                    </Alert>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      <Button variant="primary" onClick={handleApproveMilestone1}>
                        Aprobar Hito 1 → Liquidar 90/10
                      </Button>
                      <Button variant="danger" onClick={() => setShowDisputeBox(true)}>
                        Abrir Mediación Técnica 72h
                      </Button>
                    </div>
                  </>
                ) : h1State === 'SETTLED_90_10' ? (
                  <Alert tone="forest" title="Hito 1 Liquidado (SETTLED_90_10)">
                    Dispersión SEPA ejecutada (90 % proveedor / 10 % comisión Landu con factura
                    VeriFactu encadenada). Hito 2 listo para fondeo.
                  </Alert>
                ) : h1State === 'DISPUTE_72H' ? (
                  <Alert tone="danger" title="Mediación Técnica 72h Activa">
                    El reloj de Silencio Positivo ha quedado cancelado. Un arquitecto independiente de
                    Landu emitirá dictamen vinculante (Aprobar / Punch-List / Reembolso Parcial) en ≤ 72 h.
                  </Alert>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    Firma el SOW y fondea el Hito 1 para activar el seguimiento de entregables y el
                    reloj legal de revisión.
                  </p>
                )}

                {showDisputeBox ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                    <Field label="Describe el incumplimiento objetivo frente al SOW" htmlFor="cl-disp">
                      <Textarea
                        id="cl-disp"
                        placeholder="Ej. El conector SAP B1 no procesa líneas con descuentos escalonados según criterio binario 1.2..."
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                      />
                    </Field>
                    <Button variant="danger" size="sm" onClick={handleOpenDispute72h}>
                      Confirmar Apertura DISPUTE_72H
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Audit Trail */}
            <div>
              <span className="kicker">Trazabilidad Inmutable del Expediente</span>
              <ul style={{ margin: '8px 0 0', paddingLeft: '18px', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                {activityLog.map((entry, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>
                    {entry}
                  </li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
