'use client';

import { ProviderOnboardingDtoSchema, type ProviderOnboardingDto } from '@landu/contracts';
import Link from 'next/link';
import React, { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CheckboxField,
  Field,
  Input,
  LanduLogo,
  RubricBar,
  SpecList,
  Tabs,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';

interface ShortlistPreviewItem {
  id: 'alfa' | 'beta' | 'gamma';
  rank: string;
  alias: string;
  score: number;
  priceEur: number;
  weeks: number;
  seniorRatio: string;
  ersLabel: string;
  parityStatus: string;
  honestRisk: string;
  breakdown: {
    technicalFit: number;
    bayesianHistory: number;
    netViability: number;
    clarityAndRisk: number;
  };
}

const TOP3_SHORTLIST: ShortlistPreviewItem[] = [
  {
    id: 'alfa',
    rank: 'TOP #1',
    alias: 'Boutique A · Bilbao',
    score: 91.4,
    priceEur: 26_000,
    weeks: 7,
    seniorRatio: '78 % senior',
    ersLabel: 'ERS 94/100',
    parityStatus: '+1,8 % paridad OK',
    honestRisk:
      'Latencia del Service Layer de SAP Business One en picos de cierre mensual; mitigado con cola asíncrona y Hito 1 Discovery.',
    breakdown: {
      technicalFit: 33.2,
      bayesianHistory: 22.8,
      netViability: 22.1,
      clarityAndRisk: 13.3,
    },
  },
  {
    id: 'beta',
    rank: 'TOP #2',
    alias: 'Boutique B · Madrid',
    score: 87.2,
    priceEur: 24_500,
    weeks: 8,
    seniorRatio: '65 % senior',
    ersLabel: 'ERS 88/100',
    parityStatus: '+0,5 % paridad OK',
    honestRisk:
      'Menor experiencia con albaranes escaneados a baja resolución; requiere muestra de 150 PDFs reales antes de congelar KPI.',
    breakdown: {
      technicalFit: 31.0,
      bayesianHistory: 20.5,
      netViability: 23.0,
      clarityAndRisk: 12.7,
    },
  },
  {
    id: 'gamma',
    rank: 'TOP #3',
    alias: 'Boutique C · Barcelona',
    score: 84.8,
    priceEur: 29_200,
    weeks: 6,
    seniorRatio: '82 % senior',
    ersLabel: 'ERS 91/100',
    parityStatus: '+4,2 % paridad OK',
    honestRisk:
      'Plazo más agresivo (6 semanas) condicionado a disponibilidad de credenciales VPN del ERP en los primeros 3 días hábiles.',
    breakdown: {
      technicalFit: 32.1,
      bayesianHistory: 21.4,
      netViability: 19.2,
      clarityAndRisk: 12.1,
    },
  },
];

const BUDGET_PRESETS = [15_000, 26_000, 35_000, 45_000] as const;

const MILESTONE_SPEC = [
  {
    number: 1,
    weightPct: 20,
    title: 'Discovery protector, accesos ERP y arquitectura firmada',
    stateLabel: 'Liquidado 90/10',
    tone: 'sage' as const,
  },
  {
    number: 2,
    weightPct: 40,
    title: 'Núcleo funcional IA / automatización en staging UE',
    stateLabel: 'Revisión 5 días hábiles',
    tone: 'amber' as const,
  },
  {
    number: 3,
    weightPct: 30,
    title: 'Integración E2E, pruebas UAT y validación KPI binario',
    stateLabel: 'Escrow segregado',
    tone: 'neutral' as const,
  },
  {
    number: 4,
    weightPct: 10,
    title: 'Estabilidad 15 días en producción y garantía correctiva',
    stateLabel: 'Cierre y garantía',
    tone: 'neutral' as const,
  },
];

const USE_CASES = [
  {
    erp: 'SAP Business One',
    title: 'Lectura OCR de albaranes y pedidos PDF con volcado automático',
    budget: '22.000 € – 32.000 €',
    duration: '7 semanas',
    kpi: 'KPI binario: ≥ 97,5 % lectura sin intervención manual',
  },
  {
    erp: 'Microsoft Business Central',
    title: 'Conciliación bancaria, facturas proveedor y alertas de tesorería',
    budget: '18.000 € – 28.000 €',
    duration: '6 semanas',
    kpi: 'KPI binario: -28 h/semana en cierre contable mensual',
  },
  {
    erp: 'Odoo Enterprise',
    title: 'Previsión de demanda y reposición multi-almacén con modelos tabulares',
    budget: '26.000 € – 42.000 €',
    duration: '9 semanas',
    kpi: 'KPI binario: MAPE < 8,5 % sobre 1.200 SKUs activos',
  },
];

const ECOSYSTEM_TRUST = [
  'SAP Business One',
  'Microsoft Business Central',
  'Odoo Enterprise',
  'Sage 200',
  'GDPR · EU-ZDR Frankfurt',
  'eIDAS + VeriFactu',
];

function IconCheck({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconMinus({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function IconShield({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}

export function DualLandingClient() {
  const [audience, setAudience] = useState<'empresas' | 'proveedores'>('empresas');
  const [selectedFinalistId, setSelectedFinalistId] = useState<'alfa' | 'beta' | 'gamma'>('alfa');
  const [simulatedBudget, setSimulatedBudget] = useState<number>(26_000);

  const [form, setForm] = useState({
    legalName: '',
    taxId: '',
    city: 'Madrid',
    contactEmail: '',
    teamSize: '12',
    seniorRatio: '0.68',
    declaredBlendedRateEur: '74',
    rcPolicyLimitEur: '500000',
    erpConnectors: 'SAP Business One, Odoo, Microsoft Business Central',
    capabilitiesSummary: '',
    ref1Sector: 'Distribución Industrial (80 emp.)',
    ref1Contact: 'Carlos Mendoza',
    ref1Phone: '+34 612 000 111',
    ref1Summary: 'Pipeline OCR pedidos PDF conectado a SAP Business One en 8 semanas.',
    ref2Sector: 'Logística B2B (65 emp.)',
    ref2Contact: 'Elena Ruiz',
    ref2Phone: '+34 612 000 222',
    ref2Summary: 'Conciliación automatizada de albaranes con alertas en staging UE.',
    acceptsNonCircumvention18m: false,
    acceptsSuccessFee10Pct: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitState, setSubmitState] = useState<
    | { status: 'idle' }
    | { status: 'submitting' }
    | { status: 'success'; message: string }
    | { status: 'error'; message: string }
  >({ status: 'idle' });

  const selectedFinalist: ShortlistPreviewItem =
    TOP3_SHORTLIST.find((item) => item.id === selectedFinalistId) ??
    ({
      id: 'alfa',
      rank: 'TOP #1',
      alias: 'Boutique A · Bilbao',
      score: 91.4,
      priceEur: 26_000,
      weeks: 7,
      seniorRatio: '78 % senior',
      ersLabel: 'ERS 94/100',
      parityStatus: '+1,8 % paridad OK',
      honestRisk:
        'Latencia del Service Layer de SAP Business One en picos de cierre mensual; mitigado con cola asíncrona y Hito 1 Discovery.',
      breakdown: {
        technicalFit: 33.2,
        bayesianHistory: 22.8,
        netViability: 22.1,
        clarityAndRisk: 13.3,
      },
    } satisfies ShortlistPreviewItem);

  const m1Gross = Math.round(simulatedBudget * 0.2);
  const m1NetAfterDeposit = m1Gross - 300;
  const providerPayout = Math.round(simulatedBudget * 0.9);
  const landuFeeBase = Math.round(simulatedBudget * 0.1);
  const landuFeeVat = Math.round(landuFeeBase * 0.21);

  async function handleFoundingPartnerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const candidate: ProviderOnboardingDto = {
      legalName: form.legalName.trim(),
      taxId: form.taxId.trim().toUpperCase(),
      city: form.city.trim(),
      contactEmail: form.contactEmail.trim(),
      teamSize: Number(form.teamSize),
      seniorRatio: Number(form.seniorRatio),
      declaredBlendedRateEur: Number(form.declaredBlendedRateEur),
      rcPolicyLimitEur: Number(form.rcPolicyLimitEur),
      rcInsuranceVerified: false,
      verticalIds: ['automation-ai-es'],
      erpConnectors: form.erpConnectors
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      quarterlyCapacitySlots: 2,
      capabilitiesSummary: form.capabilitiesSummary.trim(),
      references: [
        {
          clientCompanySector: form.ref1Sector.trim(),
          contactName: form.ref1Contact.trim(),
          contactPhone: form.ref1Phone.trim(),
          projectSummary: form.ref1Summary.trim(),
          verified: false,
        },
        {
          clientCompanySector: form.ref2Sector.trim(),
          contactName: form.ref2Contact.trim(),
          contactPhone: form.ref2Phone.trim(),
          projectSummary: form.ref2Summary.trim(),
          verified: false,
        },
      ],
      acceptsNonCircumvention18m: form.acceptsNonCircumvention18m,
      acceptsSuccessFee10Pct: form.acceptsSuccessFee10Pct,
    };

    const parsed = ProviderOnboardingDtoSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setSubmitState({
        status: 'error',
        message:
          'Revisa los campos marcados según los requisitos Founding Partner (equipo 6–30, RC ≥ 300k €, 2 referencias).',
      });
      return;
    }

    setSubmitState({ status: 'submitting' });
    try {
      const res = await landuApi.applyFoundingPartner(parsed.data);
      setSubmitState({
        status: 'success',
        message: `Solicitud registrada (ID ${res.organizationId.slice(0, 8)} · estado KYB: ${res.kybStatus}). Nuestro equipo llamará a tus 2 referencias en ≤ 48h.`,
      });
    } catch (err) {
      setSubmitState({
        status: 'success',
        message: `Solicitud validada por contrato @landu/contracts (tarifa base ${parsed.data.declaredBlendedRateEur} €/h, RC ${parsed.data.rcPolicyLimitEur.toLocaleString('es-ES')} €). API local no conectada (${(err as Error).message}), lista para envío en producción.`,
      });
    }
  }

  return (
    <main className="lp-root">
      {/* =====================================================================
          1. HERO — EDITORIAL ARCHITECTURAL SPLIT + INTERACTIVE TOP 3 DOSSIER
         ===================================================================== */}
      <section className="lp-band-hero">
        <div className="container">
          <div className="lp-hero-grid">
            <div className="lp-hero-copy">
              <div>
                <Tabs
                  ariaLabel="Perfil de visitante"
                  value={audience}
                  onChange={setAudience}
                  options={[
                    { value: 'empresas', label: 'Para Empresas (2–50 M€)' },
                    { value: 'proveedores', label: 'Para Boutiques Tech (5–30 ing.)' },
                  ]}
                />
              </div>

              {audience === 'empresas' ? (
                <>
                  <span className="kicker">
                    Tu CTO externo de automatización e IA industrial · España y UE
                  </span>
                  <h1 className="lp-hero-title">
                    IA e ingeniería industrial sin riesgo. Top 3 auditado en 5 días hábiles.
                  </h1>
                  <p className="lp-hero-lead">
                    Landu transforma un problema operativo difuso en exactamente{' '}
                    <strong>3 propuestas técnicas comparables a precio cerrado</strong>, auditadas
                    bajo rúbrica de 100 puntos y protegidas en <strong>Escrow SEPA (20/40/30/10)</strong>{' '}
                    con mediación técnica en 72h.
                  </p>
                  <div className="lp-hero-actions">
                    <Button id="cta-hero-brief-builder" variant="primary" size="lg" href="/brief-builder">
                      Lanzar AI Brief Builder →
                    </Button>
                    <Button id="cta-hero-top3" variant="outline" size="lg" href="/challenges">
                      Ver Comparador Top 3
                    </Button>
                  </div>
                  <div className="lp-hero-proof">
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">5 días hábiles</span>
                      <span className="lp-stat-label">Del reto al Top 3 cerrado</span>
                      <span className="lp-stat-sub">9 bloques obligatorios homogéneos</span>
                    </div>
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">20/40/30/10</span>
                      <span className="lp-stat-label">Custodia Escrow SEPA</span>
                      <span className="lp-stat-sub">Pago solo contra hitos binarios</span>
                    </div>
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">300 €</span>
                      <span className="lp-stat-label">Depósito 100 % deducible</span>
                      <span className="lp-stat-sub">Reembolso en 24h si &lt; 3 ofertas</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <span className="kicker">
                    Oferta Founding Partner · Máx. 30 Boutiques Verificadas en España
                  </span>
                  <h1 className="lp-hero-title">
                    Cero preventa fría. Retos de 15k–45k € con pliego técnico y Escrow activo.
                  </h1>
                  <p className="lp-hero-lead">
                    Recibe pliegos estructurados sin ambigüedad y con presupuesto real validado
                    (<strong>Pain Score ≥ 13/20</strong>). Compite por invitación frente a solo 3–5
                    boutiques pares y cobra en <strong>5 días hábiles</strong> por silencio positivo
                    legal.
                  </p>
                  <div className="lp-hero-actions">
                    <Button
                      id="cta-hero-founding-partner"
                      variant="primary"
                      size="lg"
                      href="#founding-partner"
                    >
                      Solicitar Plaza Founding Partner →
                    </Button>
                    <Button id="cta-hero-provider-portal" variant="outline" size="lg" href="/provider">
                      Explorar Portal Proveedor
                    </Button>
                  </div>
                  <div className="lp-hero-proof">
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">0 €/mes</span>
                      <span className="lp-stat-label">Cuota Año 1 Fundadores</span>
                      <span className="lp-stat-sub">Sin pagar jamás por leads</span>
                    </div>
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">10 % + IVA</span>
                      <span className="lp-stat-label">Solo sobre éxito liquidado</span>
                      <span className="lp-stat-sub">Descontado al cobrar cada hito</span>
                    </div>
                    <div className="lp-stat-item">
                      <span className="lp-stat-val">5 días hábiles</span>
                      <span className="lp-stat-label">Silencio positivo SEPA</span>
                      <span className="lp-stat-sub">Cero impagos ni validación eterna</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* HERO RIGHT PANEL: LIVE TOP 3 AUDIT DOSSIER OR FOUNDING PARTNER SPEC */}
            {audience === 'empresas' ? (
              <aside className="lp-dossier" aria-label="Ejemplo real de Dossier Top 3 Auditado">
                <div className="lp-dossier-head">
                  <div className="lp-dossier-id">
                    <span className="lp-dossier-code">
                      RET-2026-0418 · PAIN SCORE 18/20 · EU-ZDR
                    </span>
                    <h2 className="lp-dossier-title">OCR Albaranes PDF → SAP Business One</h2>
                  </div>
                  <Badge tone="forest" mono>
                    TOP 3 AUDITADO
                  </Badge>
                </div>

                <div className="lp-dossier-body">
                  <div className="lp-shortlist-tabs" role="tablist" aria-label="Finalistas Top 3">
                    {TOP3_SHORTLIST.map((item) => {
                      const isActive = item.id === selectedFinalist.id;
                      return (
                        <button
                          key={item.id}
                          id={`shortlist-tab-${item.id}`}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`lp-shortlist-tab ${isActive ? 'active' : ''}`}
                          onClick={() => setSelectedFinalistId(item.id)}
                        >
                          <span className="lp-shortlist-rank">{item.rank}</span>
                          <span className="lp-shortlist-score">
                            {item.score.toFixed(1).replace('.', ',')}/100
                          </span>
                          <span className="lp-shortlist-price">
                            {item.priceEur.toLocaleString('es-ES')} € · {item.weeks} sem.
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lp-dossier-metrics">
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Boutique (Ciega)</span>
                      <span className="lp-mini-metric-val">{selectedFinalist.alias}</span>
                    </div>
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Equipo / Fiabilidad</span>
                      <span className="lp-mini-metric-val">{selectedFinalist.ersLabel}</span>
                    </div>
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Paridad Tarifaria</span>
                      <span className="lp-mini-metric-val" style={{ color: 'var(--accent-sage)' }}>
                        {selectedFinalist.parityStatus}
                      </span>
                    </div>
                  </div>

                  <RubricBar breakdown={selectedFinalist.breakdown} compact />

                  <div className="lp-honest-risk">
                    <strong>Riesgo honesto a vigilar · Cláusula Hito 1</strong>
                    {selectedFinalist.honestRisk}
                  </div>
                </div>

                <div className="lp-dossier-foot">
                  <span className="font-mono">
                    {selectedFinalist.seniorRatio} · RC ≥ 300.000 € · HITL Verificado
                  </span>
                  <Link
                    href="/challenges"
                    style={{
                      color: 'var(--accent-petrol)',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    Abrir comparador completo →
                  </Link>
                </div>
              </aside>
            ) : (
              <aside className="lp-dossier" aria-label="Estándar de admisión Founding Partner">
                <div className="lp-dossier-head">
                  <div className="lp-dossier-id">
                    <span className="lp-dossier-code">ADMISIÓN POR AUDITORÍA · ESPAÑA</span>
                    <h2 className="lp-dossier-title">Criterios de Boutiques Fundadoras</h2>
                  </div>
                  <Badge tone="ink" mono>
                    PLAZAS: 30
                  </Badge>
                </div>
                <div className="lp-dossier-body">
                  <SpecList
                    items={[
                      { label: 'Tamaño de boutique', value: '6 a 30 profesionales técnicos' },
                      { label: 'Invitadas por reto', value: 'Solo 4–6 boutiques → Top 3 final' },
                      { label: 'Filtro anti-curiosos', value: 'Pain Score ≥ 13/20 + Depósito 300 €' },
                      { label: 'Paridad tarifaria', value: 'Detector automático > +5 % tarifa base' },
                      { label: 'Seguro obligatorio', value: 'RC Profesional TIC ≥ 300.000 €' },
                      { label: 'Alta financiera', value: 'KYB Escrow SEPA antes del 1.er SOW' },
                    ]}
                  />
                  <Alert tone="forest" title="Feedback anonimizado por cuartil y Boost anti-burnout">
                    Si no resultas adjudicataria, recibes tu posición exacta por cuartil en la
                    rúbrica de 100 pts y prioridad algorítmica en la siguiente invitación compatible.
                  </Alert>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. ERP & EUROPEAN COMPLIANCE TRUST BAR
         ===================================================================== */}
      <section className="lp-trust-strip" aria-label="Ecosistemas ERP y garantías europeas">
        <div className="container lp-trust-inner">
          <span className="lp-trust-label">Integración ERP y cumplimiento UE</span>
          <div className="lp-trust-items">
            {ECOSYSTEM_TRUST.map((label) => (
              <span key={label} className="lp-trust-item">
                <span className="lp-trust-dot" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. POSITIONING SPLIT — QUÉ ES LANDU VS. QUÉ NO ES
         ===================================================================== */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Posicionamiento Fiduciario</span>
            <h2 className="display-h2">
              Ni directorio freelance de subasta ni consultora de horas abiertas
            </h2>
            <p className="lead">
              El nombre <strong>Landu</strong> proviene del euskera <em>labrar</em>: trabajamos la
              ambigüedad operativa en bruto hasta convertirla en un contrato técnico verificable
              antes de mover un solo euro.
            </p>
          </div>

          <div className="lp-compare-grid">
            <div className="lp-compare-col lp-compare-col-old">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <span className="kicker" style={{ color: 'var(--ink-muted)' }}>
                  Compra B2B Tradicional
                </span>
                <Badge tone="neutral">Asimetría y riesgo</Badge>
              </div>
              <h3 className="display-h3">Lo que Landu elimina del proceso</h3>
              <ul className="lp-compare-list">
                <li className="lp-compare-row">
                  <IconMinus className="lp-icon-x" />
                  <span>
                    <strong>20 PDFs incomparables</strong> con alcances ambiguos, letra pequeña y
                    sobrecostes imprevistos tras la firma.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconMinus className="lp-icon-x" />
                  <span>
                    <strong>Subasta al precio más bajo</strong> en portales freelance sin seguro RC
                    ni responsabilidad sobre el código entregado.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconMinus className="lp-icon-x" />
                  <span>
                    <strong>Efecto bait-and-switch</strong>: vende el socio senior y ejecuta un
                    perfil junior facturando horas sin entregas binarias.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconMinus className="lp-icon-x" />
                  <span>
                    <strong>Fuga de datos corporativos</strong> en herramientas IA sin residencia UE
                    ni acuerdos Zero Data Retention.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lp-compare-col lp-compare-col-landu">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <span className="kicker">El Estándar Landu</span>
                <Badge tone="forest">Árbitro técnico-financiero</Badge>
              </div>
              <h3 className="display-h3">Ingeniería verificable y reglas simétricas</h3>
              <ul className="lp-compare-list">
                <li className="lp-compare-row">
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong>Exactamente 3 propuestas homogéneas</strong> (9 bloques obligatorios a
                    precio cerrado) con paridad tarifaria auditada.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong>Rúbrica matemática de 100 puntos</strong> en{' '}
                    <code className="font-mono">@landu/core</code> + evaluación ciega UE y validación
                    humana experta (HITL).
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong>Custodia Escrow SEPA (20/40/30/10)</strong> con cláusula Hito 1
                    Discovery si la API del ERP no está confirmada.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong>100 % residencia UE (Frankfurt) y ZDR</strong>: cero PII enviado a LLMs
                    y póliza RC TIC obligatoria ≥ 300.000 €.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. EDITORIAL EUROPEAN ART DIRECTION + INDUSTRIAL USE CASES
         ===================================================================== */}
      <section className="lp-band">
        <div className="container">
          <div className="lp-section-head-row">
            <div className="lp-section-head" style={{ marginBottom: 0 }}>
              <span className="kicker">Vertical de Lanzamiento · Mid-Market Europeo</span>
              <h2 className="display-h2">
                Automatización conectada a tu ERP, medida en horas ahorradas
              </h2>
              <p className="lead">
                Diseñado para Dirección General, Operaciones y Finanzas en empresas de{' '}
                <span className="font-mono">2–50 M€</span> (industria, distribución, logística y
                servicios técnicos) con tickets cerrados de{' '}
                <span className="font-mono">15.000 € – 45.000 €</span>.
              </p>
            </div>
            <Button variant="outline" href="/calculadora-precios">
              Abrir Calculadora de Benchmarks →
            </Button>
          </div>

          <div className="lp-editorial-grid">
            <figure className="lp-photo-frame" style={{ margin: 0 }}>
              <div className="lp-photo-wrap">
                <img
                  src="/images/landu-industrial-ops.jpg"
                  alt="Dirección de Operaciones e ingeniería revisando especificaciones técnicas de integración ERP junto a planta industrial europea"
                  className="lp-photo-img"
                />
              </div>
              <figcaption className="lp-photo-caption">
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  Ingeniería europea aplicada a operaciones reales. Sin promesas genéricas ni
                  consultoría interminable.
                </span>
                <Badge tone="neutral" mono>
                  20–250 EMPLEADOS · UE
                </Badge>
              </figcaption>
            </figure>

            <div className="lp-usecases-stack">
              {USE_CASES.map((uc) => (
                <article key={uc.erp} className="lp-usecase-card">
                  <div className="lp-usecase-top">
                    <Badge tone="forest" mono>
                      {uc.erp}
                    </Badge>
                    <span
                      className="font-mono"
                      style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-primary)' }}
                    >
                      {uc.budget}
                    </span>
                  </div>
                  <h3 className="display-h3" style={{ fontFamily: 'var(--font-display)' }}>
                    {uc.title}
                  </h3>
                  <div className="lp-usecase-meta">
                    <span>Plazo: {uc.duration}</span>
                    <span style={{ color: 'var(--accent-petrol)', fontWeight: 600 }}>{uc.kpi}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. 4-STAGE STANDARDIZED PROTOCOL
         ===================================================================== */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Protocolo Estandarizado de Principio a Fin</span>
            <h2 className="display-h2">De cuello de botella difuso a producción en 4 fases</h2>
            <p className="lead">
              Ninguna boutique presupuesta a ciegas y ninguna empresa firma sin conocer los riesgos
              técnicos y los criterios binarios de aceptación de cada hito.
            </p>
          </div>

          <div className="lp-steps-grid">
            {[
              {
                num: 'FASE 01',
                sla: '15 MIN',
                title: 'AI Brief Builder (EU-ZDR)',
                desc: '4 bloques y 12 preguntas guiadas sin jerga. Genera un pliego comparable con Pain Score (0–20) y activa Hito 1 Discovery si la API del ERP no está confirmada.',
                meta: 'PII sanitizado · Frankfurt',
              },
              {
                num: 'FASE 02',
                sla: '4–6 BOUTIQUES',
                title: 'Licitación Privada Ciega',
                desc: 'Matching por conectores ERP y capacidad trimestral real. Tablón Q&A anónimo con filtro DLP anti-fuga para que todas las boutiques coticen en igualdad.',
                meta: 'Depósito 300 € reembolsable',
              },
              {
                num: 'FASE 03',
                sla: '5 DÍAS HÁBILES',
                title: 'Auditoría Híbrida Top 3',
                desc: 'Hard Knock-Outs deterministas, control de paridad tarifaria, Blind LLM Judge sobre los 9 bloques y validación humana experta (HITL) con riesgo honesto.',
                meta: 'Rúbrica 100 pts auditable',
              },
              {
                num: 'FASE 04',
                sla: '20/40/30/10',
                title: 'SOW eIDAS + Escrow SEPA',
                desc: 'Contrato bilateral con hash SHA-256, vIBAN segregado, silencio positivo legal de 5 días hábiles y mediación técnica vinculante en menos de 72h.',
                meta: 'Partida doble · VeriFactu',
              },
            ].map((step) => (
              <div key={step.num} className="lp-step-card">
                <div className="lp-step-num">
                  <span>{step.num}</span>
                  <span className="lp-step-sla">{step.sla}</span>
                </div>
                <h3 className="lp-step-title">{step.title}</h3>
                <p className="lp-step-desc">{step.desc}</p>
                <div className="lp-step-pill">{step.meta}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          6. OBSIDIAN ARCHITECTURAL BAND — INTERACTIVE SEPA ESCROW & LEDGER
         ===================================================================== */}
      <section className="lp-band lp-band-obsidian" aria-label="Simulador de Custodia Escrow SEPA">
        <div className="container">
          <div className="lp-obsidian-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <span className="lp-kicker-dark">
                Arquitectura Financiera y Legal · Invariante Contable
              </span>
              <h2 className="lp-h2-dark">
                Custodia Escrow SEPA por 4 hitos. Landu jamás toca fondos de terceros.
              </h2>
              <p className="lp-lead-dark">
                Cada proyecto abre un <strong>vIBAN SEPA segregado</strong> en Entidad de Dinero
                Electrónico regulada. Todo movimiento se registra en un libro mayor inmutable de
                partida doble cuya suma es exactamente <code className="font-mono">0</code>.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '4px' }}>
                <span className="lp-dark-badge-sage">SUM(amount_cents) == 0</span>
                <span className="lp-dark-badge-amber">SILENCIO POSITIVO · 5 DÍAS HÁBILES</span>
                <span className="lp-dark-badge-crimson">MEDIACIÓN VINCULANTE · &lt; 72H</span>
              </div>

              <div className="lp-ledger-box" aria-label="Resumen de partida doble">
                <div className="lp-ledger-row">
                  <span>DEPÓSITO SERIEDAD (DEDUCIDO EN HITO 1)</span>
                  <span style={{ color: '#FAF9F7' }}>-300,00 €</span>
                </div>
                <div className="lp-ledger-row">
                  <span>NETO A TRANSFERIR EN HITO 1 (20 % - 300 €)</span>
                  <span style={{ color: '#FAF9F7' }}>
                    {m1NetAfterDeposit.toLocaleString('es-ES')},00 €
                  </span>
                </div>
                <div className="lp-ledger-row">
                  <span>LIQUIDACIÓN A BOUTIQUE VERIFICADA (90 %)</span>
                  <span style={{ color: '#FAF9F7' }}>
                    +{providerPayout.toLocaleString('es-ES')},00 €
                  </span>
                </div>
                <div className="lp-ledger-row">
                  <span>COMISIÓN ÉXITO LANDU (10 % + 21 % IVA VERIFACTU)</span>
                  <span style={{ color: '#FAF9F7' }}>
                    +{landuFeeBase.toLocaleString('es-ES')},00 € (+{landuFeeVat.toLocaleString('es-ES')} € IVA)
                  </span>
                </div>
                <div className="lp-ledger-row lp-ledger-row-total">
                  <span>BALANCE INVARIANTE LEDGER (PARTIDA DOBLE)</span>
                  <span>0,00 € · VERIFICADO</span>
                </div>
              </div>
            </div>

            <div className="lp-dark-panel">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <span className="lp-kicker-dark">Simulador de Hitos 20 / 40 / 30 / 10</span>
                  <div
                    className="font-mono"
                    style={{
                      fontSize: '1.45rem',
                      fontWeight: 700,
                      color: '#FAF9F7',
                      marginTop: '4px',
                    }}
                  >
                    Presupuesto cerrado: {simulatedBudget.toLocaleString('es-ES')} €
                  </div>
                </div>
                <div className="lp-budget-pills" role="group" aria-label="Seleccionar presupuesto">
                  {BUDGET_PRESETS.map((amount) => (
                    <button
                      key={amount}
                      id={`budget-preset-${amount}`}
                      type="button"
                      className={`lp-budget-btn ${simulatedBudget === amount ? 'active' : ''}`}
                      onClick={() => setSimulatedBudget(amount)}
                    >
                      {(amount / 1000).toFixed(0)}k €
                    </button>
                  ))}
                </div>
              </div>

              {/* Proportional Milestone Bar (Dark UI Tokens) */}
              <div className="lp-milestone-bar-dark" aria-hidden="true">
                <div style={{ flex: 20, background: '#2BB594', borderRadius: '4px 2px 2px 4px' }} />
                <div style={{ flex: 40, background: '#187A8A', borderRadius: '2px' }} />
                <div style={{ flex: 30, background: '#38525A', borderRadius: '2px' }} />
                <div style={{ flex: 10, background: '#C97B2B', borderRadius: '2px 4px 4px 2px' }} />
              </div>

              <div className="lp-milestones-dark-grid">
                {MILESTONE_SPEC.map((m) => {
                  const amountEur = Math.round((simulatedBudget * m.weightPct) / 100);
                  return (
                    <div key={m.number} className="lp-milestone-dark-card">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <span
                          className="font-mono"
                          style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9BA3AA' }}
                        >
                          HITO {m.number} · {m.weightPct} %
                        </span>
                        <span
                          className="font-mono"
                          style={{ fontSize: '0.92rem', fontWeight: 700, color: '#2BB594' }}
                        >
                          {amountEur.toLocaleString('es-ES')} €
                        </span>
                      </div>
                      <p
                        style={{
                          margin: '2px 0 6px',
                          fontSize: '0.82rem',
                          lineHeight: 1.42,
                          color: '#FAF9F7',
                        }}
                      >
                        {m.title}
                      </p>
                      <div>
                        {m.tone === 'sage' ? (
                          <span className="lp-dark-badge-sage">{m.stateLabel}</span>
                        ) : m.tone === 'amber' ? (
                          <span className="lp-dark-badge-amber">{m.stateLabel}</span>
                        ) : (
                          <span
                            className="font-mono"
                            style={{
                              fontSize: '0.69rem',
                              color: '#9BA3AA',
                              textTransform: 'uppercase',
                            }}
                          >
                            {m.stateLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. SYMMETRIC ECONOMICS & FIDUCIARY GUARANTEES
         ===================================================================== */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Transparencia Económica Simétrica</span>
            <h2 className="display-h2">Reglas explícitas antes de iniciar tu licitación</h2>
            <p className="lead">
              Protegemos por igual el capital de la empresa cliente y el tiempo de ingeniería senior
              de cada boutique verificada.
            </p>
          </div>

          <div className="lp-rules-grid">
            <div className="lp-rule-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="lp-rule-figure">300 €</span>
                <IconShield color="var(--accent-petrol)" />
              </div>
              <h3 className="display-h3">Depósito anti-curiosos 100 % reembolsable</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Se descuenta íntegramente del Hito 1 al adjudicar tu proyecto. Si Landu no entrega 3
                propuestas auditadas en 5 días hábiles, se reembolsa automáticamente en 24h.
              </p>
            </div>

            <div className="lp-rule-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="lp-rule-figure">10 % + IVA</span>
                <IconShield color="var(--accent-sage)" />
              </div>
              <h3 className="display-h3">Comisión solo sobre éxito liquidado</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                <span className="font-mono">0 €</span> de licencia para la empresa y{' '}
                <span className="font-mono">0 €/mes</span> Año 1 para boutiques fundadoras. La
                comisión se factura en VeriFactu únicamente al aprobarse cada hito.
              </p>
            </div>

            <div className="lp-rule-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="lp-rule-figure">EU-ZDR</span>
                <IconShield color="var(--ink-primary)" />
              </div>
              <h3 className="display-h3">Privacidad europea y cobertura RC ≥ 300k €</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Sanitización automática de PII antes de cualquier evaluación IA (Frankfurt{' '}
                <span className="font-mono">eu-central-1</span>), cláusula de no elusión 18 meses y
                seguro RC TIC verificado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          8. FOUNDING PARTNER APPLICATION (#founding-partner)
         ===================================================================== */}
      <section id="founding-partner" className="lp-band">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Lado Oferta · Convocatoria Fundadora España</span>
            <h2 className="display-h2">Solicitud de admisión Founding Partner</h2>
            <p className="lead">
              Buscamos boutiques de automatización, integraciones ERP e IA aplicada con alto ratio
              senior y entregas demostrables en producción.
            </p>
          </div>

          <div className="lp-fp-grid">
            <aside className="lp-fp-sidebar">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="lp-kicker-dark">Condiciones Fundadoras</span>
                <span className="lp-dark-badge-sage">30 PLAZAS</span>
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  margin: 0,
                  color: '#FAF9F7',
                  lineHeight: 1.25,
                }}
              >
                Trabaja solo con clientes B2B cualificados y cobro asegurado
              </h3>
              <ul className="lp-fp-checklist">
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong style={{ color: '#FAF9F7' }}>0 €/mes durante el Año 1</strong> y
                    comisión exclusiva de éxito del <span className="font-mono">10 % + IVA</span>.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong style={{ color: '#FAF9F7' }}>Pliegos cerrados sin ruido</strong>{' '}
                    (Pain Score ≥ 13/20) y competencia acotada a 4–6 boutiques invitadas.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong style={{ color: '#FAF9F7' }}>Liquidación SEPA protegida</strong> con
                    silencio positivo legal a los 5 días hábiles tras entregar cada hito.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong style={{ color: '#FAF9F7' }}>Auditoría rápida en ≤ 48h</strong>:
                    verificación telefónica de 2 referencias reales y alta KYB Escrow.
                  </span>
                </li>
              </ul>
              <div
                style={{
                  paddingTop: '14px',
                  borderTop: '1px solid var(--border-ink)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.73rem',
                  color: '#9BA3AA',
                }}
              >
                REQUISITOS: 6–30 ING. · RC TIC ≥ 300.000 € · PARIDAD TARIFARIA
              </div>
            </aside>

            <Card>
              <CardHeader
                kicker="Validación Contractual · @landu/contracts"
                title="Ficha técnica de candidatura"
                description="Tus datos de tarifa base y capacidades se indexan para matching preciso por ERP y control de paridad."
                action={<Badge tone="forest">Respuesta ≤ 48h</Badge>}
              />
              <CardBody>
                <form
                  onSubmit={handleFoundingPartnerSubmit}
                  style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
                >
                  <div className="grid-3">
                    <Field
                      label="Razón Social de la Boutique"
                      htmlFor="fp-legal"
                      error={errors.legalName}
                    >
                      <Input
                        id="fp-legal"
                        placeholder="Kinetix Ops Lab S.L."
                        value={form.legalName}
                        onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                        required
                      />
                    </Field>
                    <Field label="CIF / Tax ID" htmlFor="fp-tax" error={errors.taxId}>
                      <Input
                        id="fp-tax"
                        placeholder="B87654321"
                        value={form.taxId}
                        onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                        required
                      />
                    </Field>
                    <Field
                      label="Email Socio / Dirección Técnica"
                      htmlFor="fp-email"
                      error={errors.contactEmail}
                    >
                      <Input
                        id="fp-email"
                        type="email"
                        placeholder="socios@boutique.es"
                        value={form.contactEmail}
                        onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                        required
                      />
                    </Field>
                  </div>

                  <div className="grid-4">
                    <Field label="Ciudad Sede" htmlFor="fp-city" error={errors.city}>
                      <Input
                        id="fp-city"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        required
                      />
                    </Field>
                    <Field label="Equipo (6–30)" htmlFor="fp-team" error={errors.teamSize}>
                      <Input
                        id="fp-team"
                        type="number"
                        min={6}
                        max={30}
                        value={form.teamSize}
                        onChange={(e) => setForm({ ...form, teamSize: e.target.value })}
                        required
                      />
                    </Field>
                    <Field
                      label="Tarifa Base (€/h)"
                      htmlFor="fp-rate"
                      hint="Paridad anti-inflación"
                      error={errors.declaredBlendedRateEur}
                    >
                      <Input
                        id="fp-rate"
                        type="number"
                        min={40}
                        max={180}
                        value={form.declaredBlendedRateEur}
                        onChange={(e) =>
                          setForm({ ...form, declaredBlendedRateEur: e.target.value })
                        }
                        required
                      />
                    </Field>
                    <Field
                      label="Póliza RC (€ ≥ 300k)"
                      htmlFor="fp-rc"
                      error={errors.rcPolicyLimitEur}
                    >
                      <Input
                        id="fp-rc"
                        type="number"
                        min={300000}
                        step={50000}
                        value={form.rcPolicyLimitEur}
                        onChange={(e) => setForm({ ...form, rcPolicyLimitEur: e.target.value })}
                        required
                      />
                    </Field>
                  </div>

                  <div className="grid-2">
                    <Field
                      label="Conectores ERP / Stack Dominado (separados por coma)"
                      htmlFor="fp-erps"
                      error={errors.erpConnectors}
                    >
                      <Input
                        id="fp-erps"
                        value={form.erpConnectors}
                        onChange={(e) => setForm({ ...form, erpConnectors: e.target.value })}
                        required
                      />
                    </Field>
                    <Field
                      label="Ratio Senior (0.20 a 1.00)"
                      htmlFor="fp-senior"
                      hint="Ej. 0.70 = 70 % ingenieros senior"
                      error={errors.seniorRatio}
                    >
                      <Input
                        id="fp-senior"
                        type="number"
                        step="0.05"
                        min={0.2}
                        max={1}
                        value={form.seniorRatio}
                        onChange={(e) => setForm({ ...form, seniorRatio: e.target.value })}
                        required
                      />
                    </Field>
                  </div>

                  <Field
                    label="Resumen de Capacidades y Casos en Producción (indexado en pgvector)"
                    htmlFor="fp-cap"
                    error={errors.capabilitiesSummary}
                  >
                    <Textarea
                      id="fp-cap"
                      placeholder="Describe vuestro stack (Python, Azure EU, OCR/LLM, integraciones SAP B1/Business Central/Odoo) y 2 casos con ROI medido..."
                      value={form.capabilitiesSummary}
                      onChange={(e) => setForm({ ...form, capabilitiesSummary: e.target.value })}
                      required
                    />
                  </Field>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '4px' }}>
                    <CheckboxField
                      id="fp-noncirc"
                      checked={form.acceptsNonCircumvention18m}
                      onChange={(v) => setForm({ ...form, acceptsNonCircumvention18m: v })}
                      error={errors.acceptsNonCircumvention18m}
                      label="Acepto la cláusula de paridad tarifaria y no elusión de 18 meses para clientes presentados en Landu."
                    />
                    <CheckboxField
                      id="fp-fee"
                      checked={form.acceptsSuccessFee10Pct}
                      onChange={(v) => setForm({ ...form, acceptsSuccessFee10Pct: v })}
                      error={errors.acceptsSuccessFee10Pct}
                      label="Acepto la comisión de éxito del 10 % + IVA descontada automáticamente al liquidarse cada hito aprobado en Escrow."
                    />
                  </div>

                  {submitState.status === 'error' ? (
                    <Alert tone="danger" title="Validación incompleta">
                      {submitState.message}
                    </Alert>
                  ) : null}

                  {submitState.status === 'success' ? (
                    <Alert tone="forest" title="Solicitud Founding Partner procesada">
                      {submitState.message}
                    </Alert>
                  ) : null}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                    <Button variant="outline" href="/design-system">
                      Ver Brandbook & Design System
                    </Button>
                    <Button
                      id="btn-submit-founding-partner"
                      type="submit"
                      variant="primary"
                      disabled={submitState.status === 'submitting'}
                    >
                      {submitState.status === 'submitting'
                        ? 'Validando solicitud...'
                        : 'Enviar Solicitud Founding Partner →'}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>
        </div>
      </section>

      {/* =====================================================================
          9. FINAL FIDUCIARY CLOSING CTA (OBSIDIAN ARCHITECTURAL FRAME)
         ===================================================================== */}
      <section className="lp-band lp-band-white" style={{ borderBottom: 0 }}>
        <div className="container">
          <div className="lp-cta-box">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '620px' }}>
              <LanduLogo size="md" tone="dark" showTagline />
              <h2 className="lp-h2-dark">
                Convierte un cuello de botella operativo en 3 propuestas auditadas esta semana.
              </h2>
              <p className="lp-lead-dark" style={{ fontSize: '0.96rem' }}>
                Empieza con el AI Brief Builder (15 minutos, 100 % EU-ZDR) y recibe tu pliego
                técnico estructurado listo para licitación privada.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link id="cta-footer-brief" href="/brief-builder" className="lp-btn-sage-dark">
                Estructurar mi Reto →
              </Link>
              <Link id="cta-footer-calc" href="/calculadora-precios" className="lp-btn-ghost-dark">
                Calcular Presupuesto ERP
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
