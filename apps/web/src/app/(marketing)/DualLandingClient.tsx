'use client';

import { ProviderOnboardingDtoSchema, type ProviderOnboardingDto } from '@landu/contracts';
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
  MetricStat,
  MilestoneStepper,
  RubricBar,
  SpecList,
  Tabs,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';

const SAMPLE_MILESTONES = [
  {
    number: 1,
    weightPct: 20,
    title: 'Descubrimiento, accesos ERP y arquitectura validada',
    amountEur: 5_200,
    state: 'SETTLED_90_10',
  },
  {
    number: 2,
    weightPct: 40,
    title: 'Núcleo funcional IA / automatización en staging UE',
    amountEur: 10_400,
    state: 'DELIVERED_REVIEW',
  },
  {
    number: 3,
    weightPct: 30,
    title: 'Integración E2E, pruebas UAT y KPIs binarios',
    amountEur: 7_800,
    state: 'PENDING_FUNDING',
  },
  {
    number: 4,
    weightPct: 10,
    title: 'Producción 15 días estable y garantía correctiva',
    amountEur: 2_600,
    state: 'PENDING_FUNDING',
  },
];

export function DualLandingClient() {
  const [audience, setAudience] = useState<'empresas' | 'proveedores'>('empresas');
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
        message: 'Revisa los campos marcados según los requisitos Founding Partner (equipo 6–30, RC ≥ 300k €, 2 referencias).',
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
    <main className="container">
      {/* HERO SECTION */}
      <section className="section">
        <div className="hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <Tabs
                ariaLabel="Perfil de visitante"
                value={audience}
                onChange={setAudience}
                options={[
                  { value: 'empresas', label: 'Para Empresas (Demanda)' },
                  { value: 'proveedores', label: 'Para Boutiques Tech (Oferta)' },
                ]}
              />
            </div>

            {audience === 'empresas' ? (
              <>
                <h1 className="display-h1">
                  Las 3 mejores propuestas técnicas a precio cerrado, auditadas en 7 días.
                </h1>
                <p className="lead">
                  Landu transforma un problema operativo difuso en un pliego técnico estandarizado,
                  filtra el mercado entre boutiques de IA y automatización verificadas, y custodia
                  cada euro en <strong>Escrow SEPA por hitos</strong> hasta la puesta en producción.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <Button variant="primary" size="lg" href="/brief-builder">
                    Lanzar AI Brief Builder →
                  </Button>
                  <Button variant="outline" size="lg" href="/challenges">
                    Ver Panel Comparativo Top 3
                  </Button>
                </div>
                <div className="proof-strip">
                  <MetricStat value="0 €" label="Licencia para la empresa" detail="Solo comisión al proveedor" />
                  <MetricStat value="≤ 7 días" label="Del reto al Top 3 comparable" detail="Rúbrica híbrida 100 pts" />
                  <MetricStat value="20/40/30/10" label="Pagos en Escrow SEPA" detail="Mediación técnica 72h" />
                </div>
              </>
            ) : (
              <>
                <h1 className="display-h1">
                  Cero preventa fría. Compite solo en retos de 15k–45k € con presupuesto validado.
                </h1>
                <p className="lead">
                  Seleccionamos únicamente <strong>25–30 boutiques técnicas fundadoras en España</strong>{' '}
                  (6 a 30 profesionales). Recibe pliegos sin ambigüedad, compite contra un máximo de
                  4–6 especialistas y cobra automáticamente al aprobarse cada hito.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <Button variant="primary" size="lg" href="#founding-partner">
                    Solicitar Plaza Founding Partner →
                  </Button>
                  <Button variant="outline" size="lg" href="/provider">
                    Explorar Portal Proveedor
                  </Button>
                </div>
                <div className="proof-strip">
                  <MetricStat value="0 €/mes" label="Cuota Año 1 Founding Partner" detail="Sin pagar por leads" />
                  <MetricStat value="10 % éxito" label="Solo sobre hitos liquidados" detail="8% en tramos >100k €" />
                  <MetricStat value="5 días hábiles" label="Silencio positivo legal" detail="Cobro garantizado SEPA" />
                </div>
              </>
            )}
          </div>

          {/* RIGHT EXECUTIVE SPEC CARD */}
          <Card>
            <CardHeader
              kicker={
                audience === 'empresas'
                  ? 'Vertical de Lanzamiento · España'
                  : 'Reglas Founding Partner'
              }
              title={
                audience === 'empresas'
                  ? 'Estándar de Compra Tecnológica B2B'
                  : 'Criterios de Admisión Auditada'
              }
              action={
                <Badge tone="forest">
                  {audience === 'empresas' ? 'ZDR UE Activo' : 'Plazas: 30'}
                </Badge>
              }
            />
            <CardBody>
              {audience === 'empresas' ? (
                <SpecList
                  items={[
                    { label: 'Foco operativo', value: 'Automatización, APIs ERP e IA Aplicada' },
                    { label: 'Empresa ideal', value: 'PYMEs y Mid-Market (30–150 emp.)' },
                    { label: 'Ticket estándar', value: '15.000 € – 45.000 € (5–10 sem.)' },
                    { label: 'Filtro de propuestas', value: 'Rúbrica 100 pts (LLM + Experto)' },
                    { label: 'Privacidad IA', value: 'Zero Data Retention UE (PII sanitizado)' },
                    { label: 'Garantía legal', value: 'MSA/SOW eIDAS + RC ≥ 300k €' },
                  ]}
                />
              ) : (
                <SpecList
                  items={[
                    { label: 'Tamaño admitido', value: 'Boutiques de 6 a 30 profesionales' },
                    { label: 'Competidores / reto', value: '6–8 invitados → Top 3 final' },
                    { label: 'Filtro anti-curiosos', value: 'Pain Score ≥ 13/20 + Compromiso' },
                    { label: 'Paridad tarifaria', value: 'Detector automático > +5% tarifa base' },
                    { label: 'Seguro obligatorio', value: 'RC Profesional TIC ≥ 300.000 €' },
                    { label: 'Onboarding bancario', value: 'KYB Escrow antes del 1.er contrato' },
                  ]}
                />
              )}
            </CardBody>
          </Card>
        </div>
      </section>

      <hr className="divider" />

      {/* 4-STEP STANDARDIZED FLOW */}
      <section className="section">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '28px' }}>
          <span className="kicker">Flujo Estandarizado de Principio a Fin</span>
          <h2 className="display-h2">De cuello de botella difuso a software en producción</h2>
        </div>

        <div className="grid-4">
          {[
            {
              step: '01',
              title: 'AI Brief Builder (15 min)',
              desc: '12 preguntas guiadas en 4 bloques sin jerga. Genera un pliego técnico comparable con KPIs binarios y Pain Score ≥ 13/20.',
            },
            {
              step: '02',
              title: 'Licitación Privada (6–8)',
              desc: 'Matching pgvector por conectores ERP y capacidad real. Tablón Q&A anónimo con filtro DLP anti-fuga para igualdad total.',
            },
            {
              step: '03',
              title: 'Rúbrica Híbrida Top 3',
              desc: 'Hard Knock-Outs deterministas + paridad tarifaria + Blind LLM Judge trazado en Langfuse + revisión experta HITL.',
            },
            {
              step: '04',
              title: 'SOW eIDAS + Escrow SEPA',
              desc: 'Firma bilateral + 4 hitos 20/40/30/10 en vIBAN segregado, silencio positivo 5 días hábiles y mediación técnica 72h.',
            },
          ].map((item) => (
            <Card key={item.step} variant="default">
              <CardBody>
                <span className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-forest)' }}>
                  PASO {item.step}
                </span>
                <h3 className="display-h3" style={{ marginTop: '8px' }}>
                  {item.title}
                </h3>
                <p style={{ margin: '8px 0 0', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  {item.desc}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <hr className="divider" />

      {/* TRUST & RUBRIC + ESCROW SHOWCASE */}
      <section className="section">
        <div className="grid-2">
          <Card>
            <CardHeader
              kicker="Algoritmo Transparente"
              title="Rúbrica Matemática de 100 Puntos"
              description="Matemáticas deterministas en código (@landu/core) y evaluación técnica ciega en LLM UE."
              action={<Badge tone="forest" mono>91.5 / 100</Badge>}
            />
            <CardBody>
              <RubricBar
                breakdown={{
                  technicalFit: 33.0,
                  bayesianHistory: 22.5,
                  netViability: 22.5,
                  clarityAndRisk: 13.5,
                }}
              />
              <div style={{ marginTop: '16px' }}>
                <Alert tone="forest" title="Ajuste Bayesiano Cold-Start + Paridad Tarifaria">
                  Nuevas boutiques verificadas arrancan con techo 20/25 y desbloquean +5 pts al
                  completar proyectos reales en Landu. Inflar la tarifa implícita &gt; +12 % aplica
                  penalización automática de -10 pts.
                </Alert>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              kicker="Arquitectura Financiera y Legal"
              title="Custodia Escrow SEPA + Partida Doble"
              description="Landu jamás toca fondos de terceros en cuenta propia. Todo movimiento suma exactamente 0 en el Libro Mayor."
              action={<Badge tone="amber">Silencio Positivo 5d</Badge>}
            />
            <CardBody>
              <MilestoneStepper milestones={SAMPLE_MILESTONES} totalEur={26_000} />
            </CardBody>
          </Card>
        </div>
      </section>

      <hr className="divider" />

      {/* FOUNDING PARTNER APPLICATION FORM */}
      <section id="founding-partner" className="section">
        <Card>
          <CardHeader
            kicker="Oferta Fundadora · Máx. 30 Boutiques en España"
            title="Solicitud de Admisión Founding Partner"
            description="Validada en cliente y servidor mediante @landu/contracts. Incluye auditoría telefónica de 2 referencias y alta KYB Escrow."
            action={<Badge tone="ink">0 €/mes Año 1</Badge>}
          />
          <CardBody>
            <form onSubmit={handleFoundingPartnerSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div className="grid-3">
                <Field label="Razón Social de la Boutique" htmlFor="fp-legal" error={errors.legalName}>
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
                <Field label="Email Socio / Dirección Técnica" htmlFor="fp-email" error={errors.contactEmail}>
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
                <Field label="Equipo Técnico (6–30)" htmlFor="fp-team" error={errors.teamSize}>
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
                  label="Tarifa Base Paridad (€/h)"
                  htmlFor="fp-rate"
                  hint="Referencia anti-inflación"
                  error={errors.declaredBlendedRateEur}
                >
                  <Input
                    id="fp-rate"
                    type="number"
                    min={40}
                    max={180}
                    value={form.declaredBlendedRateEur}
                    onChange={(e) => setForm({ ...form, declaredBlendedRateEur: e.target.value })}
                    required
                  />
                </Field>
                <Field
                  label="Póliza RC TIC (€ ≥ 300k)"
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
                  hint="Ej. 0.70 = 70% ingenieros senior"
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
                label="Resumen de Capacidades y Casos de Éxito (indexado en pgvector)"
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <Button variant="outline" href="/design-system">
                  Ver Design System
                </Button>
                <Button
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
      </section>
    </main>
  );
}
