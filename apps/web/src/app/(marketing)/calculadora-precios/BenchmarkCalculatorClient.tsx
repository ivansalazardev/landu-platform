'use client';

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  MetricStat,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';
import {
  computeLocalBenchmark,
  ERP_OPTIONS,
  PROCESS_OPTIONS,
  type BenchmarkResult,
  type ProcessTypeKey,
} from './benchmark-data';

interface Props {
  initialErp: string;
  initialProcess: ProcessTypeKey;
  initialApiConfirmed: boolean;
  initialWeeks: number;
  initialEstimate: BenchmarkResult;
}

function formatEur(value: number): string {
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(value)} €`;
}

export function BenchmarkCalculatorClient({
  initialErp,
  initialProcess,
  initialApiConfirmed,
  initialWeeks,
  initialEstimate,
}: Props) {
  const [erpSystem, setErpSystem] = useState(initialErp);
  const [processType, setProcessType] = useState<ProcessTypeKey>(initialProcess);
  const [apiConfirmed, setApiConfirmed] = useState(initialApiConfirmed);
  const [targetWeeks, setTargetWeeks] = useState(initialWeeks);
  const [estimate, setEstimate] = useState<BenchmarkResult>(initialEstimate);
  const [source, setSource] = useState<'api' | 'local'>('local');

  useEffect(() => {
    const local = computeLocalBenchmark({
      erpSystem,
      processType,
      apiConfirmed,
      targetWeeks,
    });
    setEstimate(local);

    let active = true;
    landuApi
      .getBenchmarkEstimate({
        erpSystem,
        processType,
        apiConfirmed,
        targetWeeks,
      })
      .then((remote) => {
        if (!active) return;
        const hito1GrossEur = Math.round(remote.estimatedMidEur * 0.2);
        const hito2Eur = Math.round(remote.estimatedMidEur * 0.4);
        const hito3Eur = Math.round(remote.estimatedMidEur * 0.3);
        const hito4Eur = remote.estimatedMidEur - hito1GrossEur - hito2Eur - hito3Eur;
        setEstimate({
          ...local,
          sampleSize: remote.sampleSize,
          kAnonymityMet: remote.kAnonymityMet,
          estimatedLowEur: remote.estimatedLowEur,
          estimatedMidEur: remote.estimatedMidEur,
          estimatedHighEur: remote.estimatedHighEur,
          avgErsScore: remote.avgErsScore,
          typicalWeeks: remote.typicalWeeks,
          hito1DiscoveryRecommended: !apiConfirmed,
          milestoneSplitEur: {
            hito1GrossEur,
            hito1NetAfterDepositEur: Math.max(0, hito1GrossEur - 300),
            hito2Eur,
            hito3Eur,
            hito4Eur,
          },
        });
        setSource('api');
      })
      .catch(() => {
        if (active) setSource('local');
      });

    return () => {
      active = false;
    };
  }, [erpSystem, processType, apiConfirmed, targetWeeks]);

  const briefBuilderHref = `/brief-builder?erp=${encodeURIComponent(erpSystem)}&proceso=${encodeURIComponent(processType)}`;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        alignItems: 'start',
      }}
    >
      {/* Left Column: Parameters */}
      <Card>
        <CardHeader
          title="Parámetros de tu Proyecto B2B"
          description="Ajusta el ERP, proceso y madurez técnica para ver rangos reales de mercado España."
          action={<Badge tone="forest">k-anonimato n ≥ 5</Badge>}
        />
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label className="label" htmlFor="calc-erp">
                ERP o Core Operativo Principal
              </label>
              <select
                id="calc-erp"
                className="select"
                value={erpSystem}
                onChange={(e) => setErpSystem(e.target.value)}
              >
                {ERP_OPTIONS.map((erp) => (
                  <option key={erp} value={erp}>
                    {erp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="calc-process">
                Tipo de Automatización / IA Industrial
              </label>
              <select
                id="calc-process"
                className="select"
                value={processType}
                onChange={(e) => setProcessType(e.target.value as ProcessTypeKey)}
              >
                {PROCESS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="label">¿API / Webhooks del ERP confirmados?</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <button
                  type="button"
                  onClick={() => setApiConfirmed(true)}
                  className={`btn ${apiConfirmed ? 'btn-primary' : 'btn-outline'} btn-sm`}
                  aria-pressed={apiConfirmed}
                >
                  Sí, API documentada
                </button>
                <button
                  type="button"
                  onClick={() => setApiConfirmed(false)}
                  className={`btn ${!apiConfirmed ? 'btn-primary' : 'btn-outline'} btn-sm`}
                  aria-pressed={!apiConfirmed}
                >
                  No / Sin confirmar
                </button>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginTop: '0.4rem' }}>
                Si la conectividad API no está validada, Landu añade automáticamente una cláusula
                protectora de Discovery técnico en el Hito 1 (20%).
              </p>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.35rem',
                }}
              >
                <label className="label" htmlFor="calc-weeks" style={{ marginBottom: 0 }}>
                  Horizonte Objetivo de Go-Live
                </label>
                <span
                  className="font-mono"
                  style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-forest)' }}
                >
                  {targetWeeks} semanas
                </span>
              </div>
              <input
                id="calc-weeks"
                type="range"
                min={4}
                max={20}
                step={1}
                value={targetWeeks}
                onChange={(e) => setTargetWeeks(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--color-forest)' }}
              />
              <div
                className="font-mono"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.72rem',
                  color: 'var(--color-ink-muted)',
                }}
              >
                <span>4 sem (Urgente)</span>
                <span>10 sem (Estándar)</span>
                <span>20 sem (Multi-planta)</span>
              </div>
            </div>

            {estimate.hito1DiscoveryRecommended && (
              <Alert tone="amber" title="Protección Hito 1 Discovery Activada (+12% buffer)">
                Al no confirmar API/permisos del ERP, el SOW estándar de Landu acota el Hito 1 a
                auditoría de conectores y prueba de concepto antes de comprometer el 80% restante.
              </Alert>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Right Column: Live Swiss Ledger Benchmark Output */}
      <Card>
        <CardHeader
          title="Benchmark de Mercado & Escrow 20/40/30/10"
          description={`Cohorte anonimizada (${estimate.sampleSize} proyectos comparables · ${source === 'api' ? 'API Data Moat en vivo' : 'Cohorte SSR'})`}
          action={
            <Badge tone={estimate.kAnonymityMet ? 'forest' : 'amber'}>
              ERS {estimate.avgErsScore}/100
            </Badge>
          }
        />
        <CardBody>
          {/* Price Band */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '0.75rem',
              marginBottom: '1.25rem',
            }}
          >
            <div
              style={{
                padding: '0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-alabaster)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div className="eyebrow" style={{ marginBottom: '0.2rem' }}>
                P25 Conservador
              </div>
              <div className="font-mono" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                {formatEur(estimate.estimatedLowEur)}
              </div>
            </div>

            <div
              style={{
                padding: '0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-forest-tint)',
                border: '1px solid var(--color-forest)',
              }}
            >
              <div className="eyebrow" style={{ marginBottom: '0.2rem', color: 'var(--color-forest)' }}>
                Mediana Mercado
              </div>
              <div
                className="font-mono"
                style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-forest)' }}
              >
                {formatEur(estimate.estimatedMidEur)}
              </div>
            </div>

            <div
              style={{
                padding: '0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-alabaster)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div className="eyebrow" style={{ marginBottom: '0.2rem' }}>
                P75 Alta Complejidad
              </div>
              <div className="font-mono" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                {formatEur(estimate.estimatedHighEur)}
              </div>
            </div>
          </div>

          {/* ERS & Reliability Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1.25rem',
            }}
          >
            <MetricStat
              label="Duración típica"
              value={`${estimate.typicalWeeks} sem`}
              detail="Go-Live UAT"
            />
            <MetricStat
              label="Entrega en plazo"
              value={`${estimate.onTimeDeliveryPct}%`}
              detail="Cohorte k-anon"
            />
            <MetricStat
              label="Change Orders"
              value={`${estimate.avgChangeOrderPct}%`}
              detail="Sobre alcance"
            />
          </div>

          {/* Escrow 20/40/30/10 Schedule */}
          <div
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              padding: '1rem',
              background: 'var(--color-surface)',
              marginBottom: '1.25rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.65rem',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                Calendario Escrow SEPA vIBAN (20 / 40 / 30 / 10)
              </span>
              <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--color-forest)' }}>
                −300 € depósito deducible
              </span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.45rem 0' }}>Hito 1 · Kickoff &amp; Discovery (20%)</td>
                  <td className="font-mono" style={{ textAlign: 'right', padding: '0.45rem 0' }}>
                    {formatEur(estimate.milestoneSplitEur.hito1NetAfterDepositEur)}{' '}
                    <span style={{ color: 'var(--color-ink-muted)', fontSize: '0.75rem' }}>
                      (bruto {formatEur(estimate.milestoneSplitEur.hito1GrossEur)} − 300 €)
                    </span>
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.45rem 0' }}>Hito 2 · Núcleo Funcional (40%)</td>
                  <td className="font-mono" style={{ textAlign: 'right', padding: '0.45rem 0' }}>
                    {formatEur(estimate.milestoneSplitEur.hito2Eur)}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.45rem 0' }}>Hito 3 · Integración &amp; UAT (30%)</td>
                  <td className="font-mono" style={{ textAlign: 'right', padding: '0.45rem 0' }}>
                    {formatEur(estimate.milestoneSplitEur.hito3Eur)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '0.45rem 0' }}>Hito 4 · Estabilización 15d (10%)</td>
                  <td className="font-mono" style={{ textAlign: 'right', padding: '0.45rem 0' }}>
                    {formatEur(estimate.milestoneSplitEur.hito4Eur)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <Button variant="primary" size="lg" href={briefBuilderHref}>
              Estructurar este Reto con AI Brief Builder →
            </Button>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
              Recibe exactamente 3 propuestas comparables en 5 días hábiles.
            </span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
