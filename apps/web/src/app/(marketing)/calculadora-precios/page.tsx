import type { Metadata } from 'next';
import React from 'react';
import { Badge, Button, Card, CardBody, CardHeader } from '@/components/ui';
import { BenchmarkCalculatorClient } from './BenchmarkCalculatorClient';
import {
  computeLocalBenchmark,
  ERP_OPTIONS,
  getAllSsrCategoryBenchmarks,
  PROCESS_OPTIONS,
  type ProcessTypeKey,
} from './benchmark-data';

type SearchParamsInput = Promise<{
  erp?: string;
  proceso?: string;
  api?: string;
  semanas?: string;
}>;

function resolveQuery(params: {
  erp?: string;
  proceso?: string;
  api?: string;
  semanas?: string;
}) {
  const erpSystem =
    ERP_OPTIONS.find((e) => e.toLowerCase() === (params.erp ?? '').toLowerCase()) ??
    'SAP Business One';
  const processType: ProcessTypeKey =
    PROCESS_OPTIONS.find((p) => p.value === params.proceso)?.value ?? 'erp_api_integration';
  const apiConfirmed = params.api !== 'false';
  const parsedWeeks = Number.parseInt(params.semanas ?? '8', 10);
  const targetWeeks = Number.isFinite(parsedWeeks)
    ? Math.max(4, Math.min(20, parsedWeeks))
    : 8;

  return { erpSystem, processType, apiConfirmed, targetWeeks };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}): Promise<Metadata> {
  const resolved = resolveQuery(await searchParams);
  const processLabel =
    PROCESS_OPTIONS.find((p) => p.value === resolved.processType)?.shortLabel ??
    'Automatización e IA B2B';
  const estimate = computeLocalBenchmark(resolved);

  const title = `Cuánto cuesta ${processLabel} en ${resolved.erpSystem} (${estimate.estimatedLowEur.toLocaleString('es-ES')} € – ${estimate.estimatedHighEur.toLocaleString('es-ES')} €) | Landu`;
  const description = `Benchmark B2B España con k-anonimato (n=${estimate.sampleSize}): mediana ${estimate.estimatedMidEur.toLocaleString('es-ES')} €, duración típica ${estimate.typicalWeeks} semanas, ERS ${estimate.avgErsScore}/100 y calendario Escrow 20/40/30/10.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'es_ES',
      siteName: 'Landu',
    },
    alternates: {
      canonical: '/calculadora-precios',
    },
  };
}

export default async function CalculadoraPreciosPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const resolved = resolveQuery(await searchParams);
  const initialEstimate = computeLocalBenchmark(resolved);
  const categoryBenchmarks = getAllSsrCategoryBenchmarks();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Calculadora Pública de Benchmarking B2B Landu',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
    description:
      'Estimador público de precios, plazos y Execution Reliability Score (ERS) para proyectos de Automatización e IA Industrial en España.',
  };

  return (
    <main className="section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Editorial Hero */}
        <header style={{ maxWidth: '820px' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <Badge tone="forest">Data Moat Landu · UE</Badge>
            <Badge tone="neutral">k-anonimato estricto (n ≥ 5)</Badge>
            <Badge tone="amber">Actualizado Q1 España</Badge>
          </div>
          <h1
            className="font-serif"
            style={{
              fontSize: 'clamp(2rem, 4vw, 2.85rem)',
              lineHeight: 1.12,
              marginBottom: '0.85rem',
            }}
          >
            Calculadora de Precios y Fiabilidad (ERS) para Proyectos B2B de Automatización e IA
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--color-ink-secondary)', lineHeight: 1.6 }}>
            Compara rangos reales de mercado España (P25 · Mediana · P75), duración de implantación
            y el índice <strong>Execution Reliability Score (ERS)</strong> antes de pedir
            presupuesto. Todos los datos son agregados anonimizados sin exponer nunca identidad de
            clientes ni boutiques.
          </p>
        </header>

        {/* Interactive Calculator */}
        <BenchmarkCalculatorClient
          initialErp={resolved.erpSystem}
          initialProcess={resolved.processType}
          initialApiConfirmed={resolved.apiConfirmed}
          initialWeeks={resolved.targetWeeks}
          initialEstimate={initialEstimate}
        />

        {/* SSR Crawlable Market Index Table */}
        <Card>
          <CardHeader
            title="Índice de Mercado España por Vertical de Automatización (SSR)"
            description="Agregados públicos con umbral k ≥ 5 proyectos por categoría. Fórmula ERS = 100 − (1.5·%retraso + 2.5·%changeOrders + 25·disputas)."
          />
          <CardBody>
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.9rem',
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: '2px solid var(--color-border-strong)',
                      textAlign: 'left',
                    }}
                  >
                    <th style={{ padding: '0.65rem 0.5rem' }}>Categoría de Proyecto</th>
                    <th style={{ padding: '0.65rem 0.5rem' }}>Muestra (k-anon)</th>
                    <th style={{ padding: '0.65rem 0.5rem' }}>Mediana España</th>
                    <th style={{ padding: '0.65rem 0.5rem' }}>Plazo típico</th>
                    <th style={{ padding: '0.65rem 0.5rem' }}>ERS Medio</th>
                    <th style={{ padding: '0.65rem 0.5rem', textAlign: 'right' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryBenchmarks.map((row) => (
                    <tr
                      key={row.processType}
                      style={{ borderBottom: '1px solid var(--color-border)' }}
                    >
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 500 }}>{row.label}</td>
                      <td className="font-mono" style={{ padding: '0.75rem 0.5rem' }}>
                        n = {row.sampleSize}
                      </td>
                      <td
                        className="font-mono"
                        style={{
                          padding: '0.75rem 0.5rem',
                          fontWeight: 600,
                          color: 'var(--color-forest)',
                        }}
                      >
                        {row.medianEur.toLocaleString('es-ES')} €
                      </td>
                      <td className="font-mono" style={{ padding: '0.75rem 0.5rem' }}>
                        {row.typicalWeeks} semanas
                      </td>
                      <td className="font-mono" style={{ padding: '0.75rem 0.5rem' }}>
                        {row.avgErsScore} / 100
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                        <Button
                          variant="outline"
                          size="sm"
                          href={`/brief-builder?proceso=${encodeURIComponent(row.processType)}`}
                        >
                          Crear Brief
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
