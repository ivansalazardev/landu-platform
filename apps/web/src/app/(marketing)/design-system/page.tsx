import type { Metadata } from 'next';
import React from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  LanduLogo,
  LanduMark,
  MetricStat,
  MilestoneStepper,
  PainScoreGauge,
  RubricBar,
  Select,
  SpecList,
} from '@/components/ui';

export const metadata: Metadata = {
  title: 'Design System — Prism Triad (C4)',
  description:
    'Sistema visual oficial de Landu (Propuesta 4 · C4): logotipo Prism Triad con L custom, paleta Studio Paper + Obsidian + Deep Petrol + Signal Sage, tipografía Outfit + Inter + JetBrains Mono y componentes B2B.',
};

const COLOR_TOKENS = [
  { name: 'Studio Paper', varName: '--bg-page', hex: '#FAF9F7', role: 'Fondo editorial principal' },
  { name: 'Pure Surface', varName: '--bg-surface', hex: '#FFFFFF', role: 'Tarjetas y formularios' },
  { name: 'Obsidian', varName: '--bg-ink', hex: '#111315', role: 'Bloques de autoridad y modo oscuro' },
  { name: 'Deep Petrol', varName: '--accent-petrol', hex: '#0E4D58', role: 'Acción primaria, ingeniería y faceta vertical' },
  { name: 'Signal Sage', varName: '--accent-sage', hex: '#1F8A70', role: 'Verificación, Escrow OK y faceta horizontal' },
  { name: 'Burnished Amber', varName: '--accent-amber', hex: '#A1540A', role: 'Silencio positivo 5d y alertas de revisión' },
  { name: 'Swiss Crimson', varName: '--accent-danger', hex: '#9F2D2D', role: 'Knock-Outs (KO), disputas 72h y DLP' },
  { name: 'Hairline Stone', varName: '--border-hairline', hex: '#E4E1DA', role: 'Retícula y divisores de precisión' },
];

export default function DesignSystemPage() {
  return (
    <main className="container">
      <section className="section">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '780px' }}>
          <span className="kicker">Landu Brand &amp; UI Architecture · Propuesta 4 Oficial (C4)</span>
          <h1 className="display-h1">Prism Triad Design System</h1>
          <p className="lead">
            Sistema visual contemporáneo de ingeniería y custodia fiduciaria B2B: isotipo geométrico
            Prism Triad, wordmark propietario C4 («L» Prisma Custom) y paleta Deep Petrol + Signal Sage.
          </p>
        </div>
      </section>

      <hr className="divider" />

      {/* 1. LOGO & MARK SYSTEM */}
      <section className="section">
        <div style={{ marginBottom: '20px' }}>
          <span className="kicker">01 · Identidad Vectorial Oficial (C4)</span>
          <h2 className="display-h2" style={{ marginTop: '6px' }}>
            Logotipo Prism Triad + Wordmark «L» Prisma Custom
          </h2>
        </div>

        <div className="grid-3">
          <Card>
            <CardHeader kicker="Superficie Studio Paper" title="Versión Principal (Light)" />
            <CardBody
              style={{
                background: 'var(--bg-page)',
                minHeight: '150px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LanduLogo size="lg" tone="light" showTagline />
            </CardBody>
          </Card>

          <Card variant="ink">
            <div
              style={{
                padding: '20px 22px 14px',
                borderBottom: '1px solid var(--border-ink)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span className="kicker" style={{ color: '#2BB594' }}>
                Superficie Obsidian
              </span>
              <h3 className="display-h3" style={{ color: '#FAF9F7' }}>
                Versión Invertida (Dark)
              </h3>
            </div>
            <CardBody
              style={{
                minHeight: '150px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LanduLogo size="lg" tone="dark" showTagline />
            </CardBody>
          </Card>

          <Card>
            <CardHeader kicker="Sello / Favicon / Merch" title="Isotipo Color, Monocromo & App Icon" />
            <CardBody
              style={{
                minHeight: '150px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
              }}
            >
              <LanduMark size={44} tone="color" />
              <LanduMark size={44} tone="mono" />
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '12px',
                  background: '#111315',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LanduMark size={36} tone="color-dark" />
              </div>
            </CardBody>
          </Card>
        </div>
      </section>

      <hr className="divider" />

      {/* 2. COLOR TOKENS */}
      <section className="section">
        <div style={{ marginBottom: '20px' }}>
          <span className="kicker">02 · Tokens Cromáticos Semánticos</span>
          <h2 className="display-h2" style={{ marginTop: '6px' }}>
            Paleta Prism Triad
          </h2>
        </div>

        <div className="grid-4">
          {COLOR_TOKENS.map((t) => (
            <Card key={t.varName}>
              <div
                style={{
                  height: '74px',
                  background: t.hex,
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              />
              <CardBody style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: '0.88rem' }}>{t.name}</strong>
                  <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                    {t.hex}
                  </span>
                </div>
                <p className="font-mono" style={{ margin: '4px 0 6px', fontSize: '0.72rem', color: 'var(--accent-forest)' }}>
                  var({t.varName})
                </p>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                  {t.role}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <hr className="divider" />

      {/* 3. TYPOGRAPHY & CORE PRIMITIVES */}
      <section className="section">
        <div className="grid-2">
          <Card>
            <CardHeader
              kicker="03 · Jerarquía Tipográfica"
              title="Outfit · Inter · JetBrains Mono"
            />
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <span className="kicker">Display H1 · Outfit 600</span>
                <p className="display-h2" style={{ marginTop: '4px' }}>
                  Rigor de ingeniería, custodia fiduciaria.
                </p>
              </div>
              <div>
                <span className="kicker">Body UI · Inter 400/600</span>
                <p style={{ margin: '4px 0 0', fontSize: '0.94rem', color: 'var(--ink-secondary)' }}>
                  Contraste WCAG AAA sobre Studio Paper, diseñado para lectura prolongada de
                  pliegos técnicos, cláusulas MSA y matrices comparativas Top 3.
                </p>
              </div>
              <div>
                <span className="kicker">Datos Financieros · JetBrains Mono Tabular</span>
                <div
                  className="font-mono"
                  style={{
                    marginTop: '6px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                    fontSize: '0.84rem',
                  }}
                >
                  SUM(ledger_entries.amount_cents) == 0 · vIBAN LU28 0019 4006 4475 0000
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader kicker="04 · Controles y Estados" title="Botones, Badges y Alertas" />
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <Button variant="primary">Primario Forest</Button>
                <Button variant="dark">Deep Ink</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger" size="sm">
                  Abrir Disputa 72h
                </Button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <Badge tone="forest">KYB Verificado</Badge>
                <Badge tone="amber">Silencio Positivo: 5d</Badge>
                <Badge tone="danger">KO-1 Excede Presupuesto</Badge>
                <Badge tone="ink" mono>
                  LND-2026-042
                </Badge>
                <Badge tone="neutral">Borrador</Badge>
              </div>

              <Alert tone="amber" title="Cláusula Automática Hito 1">
                Si el acceso API al ERP no está confirmado, el pliego inyecta válvula de salida limpia
                tras auditoría de conectividad en Hito 1 (20 %).
              </Alert>
            </CardBody>
          </Card>
        </div>
      </section>

      <hr className="divider" />

      {/* 4. DOMAIN COMPONENTS */}
      <section className="section">
        <div style={{ marginBottom: '20px' }}>
          <span className="kicker">05 · Componentes Específicos de Dominio Landu</span>
          <h2 className="display-h2" style={{ marginTop: '6px' }}>
            Rúbrica 100 pts, Pain Score, Hitos Escrow y Formularios
          </h2>
        </div>

        <div className="grid-2" style={{ marginBottom: '20px' }}>
          <Card>
            <CardHeader title="PainScoreGauge + MetricStat + SpecList" />
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <PainScoreGauge score={17} threshold={13} />
              <div className="grid-3">
                <MetricStat value="91.5" label="Score Top #1" />
                <MetricStat value="7,2 h" label="Horas Landu Ops" />
                <MetricStat value="96,4" label="ERS Proveedor" />
              </div>
              <SpecList
                items={[
                  { label: 'Motor de Reglas', value: '@landu/core (0 deps framework)' },
                  { label: 'Contratos Zod', value: '@landu/contracts (API + Web)' },
                ]}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="RubricBar + Controles de Formulario" />
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <RubricBar
                breakdown={{
                  technicalFit: 32.5,
                  bayesianHistory: 23.0,
                  netViability: 22.0,
                  clarityAndRisk: 14.0,
                }}
                compact
              />
              <div className="grid-2">
                <Field label="ERP Corporativo" htmlFor="ds-erp">
                  <Input id="ds-erp" defaultValue="SAP Business One" readOnly />
                </Field>
                <Field label="Compromiso" htmlFor="ds-commit">
                  <Select id="ds-commit" defaultValue="refundable_deposit_300">
                    <option value="refundable_deposit_300">Depósito reembolsable 300 €</option>
                    <option value="agenda_lock">Compromiso de Agenda</option>
                  </Select>
                </Field>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="MilestoneStepper · Calendario Escrow SEPA 20 / 40 / 30 / 10" />
          <CardBody>
            <MilestoneStepper
              totalEur={30_000}
              milestones={[
                { number: 1, weightPct: 20, title: 'Arquitectura & Accesos ERP', amountEur: 6_000, state: 'SETTLED_90_10' },
                { number: 2, weightPct: 40, title: 'Núcleo Funcional Staging UE', amountEur: 12_000, state: 'ESCROW_FUNDED' },
                { number: 3, weightPct: 30, title: 'Integración E2E & UAT', amountEur: 9_000, state: 'PENDING_FUNDING' },
                { number: 4, weightPct: 10, title: 'Producción 15d & Garantía', amountEur: 3_000, state: 'PENDING_FUNDING' },
              ]}
            />
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
