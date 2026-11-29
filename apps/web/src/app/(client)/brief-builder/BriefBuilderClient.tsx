'use client';

import {
  BriefInterviewInputSchema,
  type BriefInterviewInput,
  type GenerateBriefResponse,
} from '@landu/contracts';
import { AUTOMATION_AI_ES_PACK, calculatePainScore } from '@landu/core';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Field,
  Input,
  MilestoneStepper,
  PainScoreGauge,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';

const DRAFT_STORAGE_KEY = 'landu:brief-builder:draft:v1';

const PRESETS: Record<string, BriefInterviewInput> = {
  distribucion: {
    verticalId: 'automation-ai-es',
    companySectorProfile: 'Distribución Mayorista Industrial (78 empleados · España)',
    manualProcessPain:
      'Recepción manual de 140 pedidos diarios en PDF/email con formatos distintos de clientes y grabación línea por línea en SAP Business One.',
    quantifiedCostText:
      '3 administrativos dedicando 28 h/semana (coste ~6.200 EUR/mes) + 4,5 % de errores en referencias y precios que generan abonos.',
    successKpiText:
      'Lectura y volcado automatizado del 90 % de pedidos en < 90 segundos con validación humana solo por excepción (< 1,5 % error).',
    erpSystem: 'SAP Business One',
    infraMode: 'onprem_unknown',
    apiConfirmed: false,
    dataFormats: 'PDFs desestructurados + adjuntos de correo',
    usersSummary: '6 administrativos de ventas y 1 responsable de operaciones',
    securityRequirements: 'Datos mercantiles UE (RGPD + inferencia Zero Data Retention Frankfurt)',
    internalOwnerCommitment: 'Responsable de Operaciones con 3 h/semana asignadas',
    targetWeeks: 8,
    budgetMinEur: 20_000,
    budgetMaxEur: 35_000,
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'refundable_deposit_300',
  },
  industria: {
    verticalId: 'automation-ai-es',
    companySectorProfile: 'Fabricación Auxiliar de Automoción (115 empleados · País Vasco)',
    manualProcessPain:
      'Generación manual de certificados de calidad, partes de incidencias de planta y conciliación de albaranes en hojas Excel desconectadas.',
    quantifiedCostText:
      'Retrasos de 4 días en cierre de lotes, ~4.800 EUR/mes en horas administrativas y penalizaciones de clientes Tier-1.',
    successKpiText:
      'Trazabilidad documental automatizada con extracción IA y alertas en tiempo real integradas con Business Central en < 5 min/lote.',
    erpSystem: 'Microsoft Dynamics 365 Business Central',
    infraMode: 'cloud_api',
    apiConfirmed: true,
    dataFormats: 'PDFs técnicos + hojas Excel variables + fotos desde tablet',
    usersSummary: '12 técnicos de calidad/planta y 2 jefes de producción',
    securityRequirements: 'Secretos industriales en cloud privado UE (Azure Europa · ZDR)',
    internalOwnerCommitment: 'Director de Calidad con 2 h/semana asignadas',
    targetWeeks: 9,
    budgetMinEur: 22_000,
    budgetMaxEur: 38_000,
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'agenda_lock',
  },
  servicios: {
    verticalId: 'automation-ai-es',
    companySectorProfile: 'Ingeniería e Instalaciones Técnicas B2B (46 empleados · Valencia)',
    manualProcessPain:
      'Elaboración lenta de presupuestos técnicos comparando tarifas de 18 fabricantes en PDF y Excel de proyectos previos.',
    quantifiedCostText:
      'Cada presupuesto consume 14 horas de ingeniero senior (~5.100 EUR/mes); rechazamos 25 % de oportunidades por plazo.',
    successKpiText:
      'Copiloto IA interno sobre histórico de obras y tarifas que genera borrador técnico-económico preciso en < 45 minutos.',
    erpSystem: 'Odoo Enterprise + SharePoint',
    infraMode: 'cloud_api',
    apiConfirmed: true,
    dataFormats: 'PDFs de pliegos + catálogos Excel + histórico Word/PDF',
    usersSummary: '8 ingenieros de estudios y dirección técnica',
    securityRequirements: 'Confidencialidad comercial estricta sin entrenamiento de modelos públicos',
    internalOwnerCommitment: 'Director Técnico con 2 h/semana asignadas',
    targetWeeks: 7,
    budgetMinEur: 15_000,
    budgetMaxEur: 25_000,
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'refundable_deposit_300',
  },
};

export function BriefBuilderClient() {
  const [step, setStep] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [form, setForm] = useState<BriefInterviewInput>(PRESETS.distribucion!);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [challengeId] = useState<string>(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : '44444444-4444-4444-8444-444444444444',
  );
  const [generated, setGenerated] = useState<GenerateBriefResponse | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ tone: 'forest' | 'amber' | 'danger'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = BriefInterviewInputSchema.safeParse(JSON.parse(saved));
        if (parsed.success) setForm(parsed.data);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const livePain = useMemo(
    () =>
      calculatePainScore({
        quantifiedCostText: form.quantifiedCostText,
        successKpiText: form.successKpiText,
        deciderInvolvement: form.deciderInvolvement,
        commitmentMode: form.commitmentMode,
        apiConfirmed: form.apiConfirmed,
        budgetMinEur: form.budgetMinEur,
        budgetMaxEur: form.budgetMaxEur,
        erpSystem: form.erpSystem,
      }),
    [form],
  );

  const liveMilestones = useMemo(
    () =>
      AUTOMATION_AI_ES_PACK.defaultMilestones.map((m) => ({
        number: m.number,
        weightPct: m.weightPct,
        title: m.title,
        amountEur: Math.round((livePain.benchmarkEur.mid * m.weightPct) / 100),
      })),
    [livePain.benchmarkEur.mid],
  );

  const liveMarkdown = useMemo(() => {
    if (generated?.anonymizedMarkdown) return generated.anonymizedMarkdown;
    return [
      `# Pliego Técnico Estandarizado (Borrador) — Vertical ${AUTOMATION_AI_ES_PACK.id}`,
      `- **Perfil Cliente (Anonimizado):** ${form.companySectorProfile}`,
      `- **Pain Score:** ${livePain.painScore}/20 (${livePain.qualified ? 'APTO' : 'EN REVISIÓN'})`,
      `- **ERP / Integración:** ${form.erpSystem} (${form.infraMode} · API confirmada: ${form.apiConfirmed ? 'Sí' : 'No'})`,
      `- **Horquilla:** ${form.budgetMinEur.toLocaleString('es-ES')} € – ${form.budgetMaxEur.toLocaleString('es-ES')} € · **Plazo:** ${form.targetWeeks} semanas`,
      ``,
      `## Dolor Operativo`,
      form.manualProcessPain,
      ``,
      `## KPI de Aceptación`,
      form.successKpiText,
      livePain.hito1AssumptionClause ? `\n> **Cláusula Hito 1:** ${livePain.hito1AssumptionClause}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [form, generated, livePain]);

  function saveLocalDraft() {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      setDraftSavedAt(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
      setStatusMsg({ tone: 'forest', text: 'Borrador guardado localmente. Puedes reanudarlo en cualquier momento.' });
    } catch {
      setStatusMsg({ tone: 'amber', text: 'No se pudo acceder al almacenamiento local del navegador.' });
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([liveMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generated?.publicCode ?? 'landu-pliego-borrador'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handlePublishBrief() {
    const parsed = BriefInterviewInputSchema.safeParse(form);
    if (!parsed.success) {
      setStatusMsg({
        tone: 'danger',
        text: `Completa todos los campos requeridos: ${parsed.error.issues[0]?.message ?? 'Datos inválidos'}`,
      });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await landuApi.generateBrief(challengeId, parsed.data);
      setGenerated(res);
      setStatusMsg({
        tone: 'forest',
        text: `Reto ${res.publicCode} generado vía API (ZDR UE · Pain Score ${res.painScore}/20). Listo para invitar 6–8 boutiques.`,
      });
    } catch (err) {
      setStatusMsg({
        tone: 'amber',
        text: `Pliego validado localmente con @landu/contracts y @landu/core (Pain Score ${livePain.painScore}/20). API offline (${(err as Error).message}); puedes descargar el .md ahora.`,
      });
    } finally {
      setSubmitting(false);
    }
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
            <span className="kicker">Módulo 1 · VerticalPack {AUTOMATION_AI_ES_PACK.id}</span>
            <h1 className="display-h2" style={{ marginTop: '6px' }}>
              AI Brief Builder (12 Preguntas · 4 Bloques)
            </h1>
            <p className="lead" style={{ marginTop: '6px', maxWidth: '680px' }}>
              Convierte tu cuello de botella en un pliego técnico comparable con sanitización PII
              previa (Zero Data Retention UE) y protocolo anti-window-shopping.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setForm(PRESETS.distribucion!)}
            >
              Caso Distribución SAP B1
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setForm(PRESETS.industria!)}
            >
              Caso Industria BC
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setForm(PRESETS.servicios!)}
            >
              Caso Ingeniería Odoo
            </Button>
          </div>
        </div>

        <div className="hero-grid">
          {/* LEFT: 4-BLOCK WIZARD */}
          <Card>
            <CardHeader
              title="Entrevista Estructurada"
              action={
                draftSavedAt ? (
                  <Badge tone="neutral" mono>
                    Guardado {draftSavedAt}
                  </Badge>
                ) : (
                  <Badge tone="forest">ZDR UE</Badge>
                )
              }
            />
            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <Tabs
                ariaLabel="Bloques del AI Brief Builder"
                value={step}
                onChange={setStep}
                options={[
                  { value: 'A', label: 'A · Dolor & KPI' },
                  { value: 'B', label: 'B · ERP & Datos' },
                  { value: 'C', label: 'C · Seguridad & Equipo' },
                  { value: 'D', label: 'D · Presupuesto & Activación' },
                ]}
              />

              {step === 'A' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <Field
                    label="Perfil Anonimizado de Empresa (Sector + Tamaño)"
                    htmlFor="bb-profile"
                    hint="Nunca revelamos tu razón social antes de la selección finalista Top 3."
                  >
                    <Input
                      id="bb-profile"
                      value={form.companySectorProfile}
                      onChange={(e) => setForm({ ...form, companySectorProfile: e.target.value })}
                    />
                  </Field>
                  <Field label="P1 · ¿Qué proceso concreto hoy es manual, lento o con errores?" htmlFor="bb-pain">
                    <Textarea
                      id="bb-pain"
                      value={form.manualProcessPain}
                      onChange={(e) => setForm({ ...form, manualProcessPain: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="P2 · Impacto cuantificado actual (horas/semana, €/mes, tasa de error)"
                    htmlFor="bb-cost"
                  >
                    <Textarea
                      id="bb-cost"
                      value={form.quantifiedCostText}
                      onChange={(e) => setForm({ ...form, quantifiedCostText: e.target.value })}
                    />
                  </Field>
                  <Field label="P3 · KPI binario de éxito a 60 días" htmlFor="bb-kpi">
                    <Textarea
                      id="bb-kpi"
                      value={form.successKpiText}
                      onChange={(e) => setForm({ ...form, successKpiText: e.target.value })}
                    />
                  </Field>
                </div>
              ) : null}

              {step === 'B' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <Field label="P4 · ERP o software nuclear implicado" htmlFor="bb-erp">
                    <Input
                      id="bb-erp"
                      value={form.erpSystem}
                      onChange={(e) => setForm({ ...form, erpSystem: e.target.value })}
                    />
                  </Field>
                  <div className="grid-2">
                    <Field label="P5 · Infraestructura del ERP" htmlFor="bb-infra">
                      <Select
                        id="bb-infra"
                        value={form.infraMode}
                        onChange={(e) => {
                          const mode = e.target.value as BriefInterviewInput['infraMode'];
                          setForm({
                            ...form,
                            infraMode: mode,
                            apiConfirmed: mode !== 'onprem_unknown',
                          });
                        }}
                      >
                        <option value="cloud_api">Cloud con API REST confirmada</option>
                        <option value="onprem_api">On-Premise con acceso API/BD confirmado</option>
                        <option value="onprem_unknown">On-Premise sin API confirmada aún</option>
                      </Select>
                    </Field>
                    <Field label="¿Acceso API confirmado?" htmlFor="bb-api">
                      <Select
                        id="bb-api"
                        value={form.apiConfirmed ? 'yes' : 'no'}
                        onChange={(e) => setForm({ ...form, apiConfirmed: e.target.value === 'yes' })}
                      >
                        <option value="yes">Sí, confirmado</option>
                        <option value="no">No — activar cláusula Hito 1</option>
                      </Select>
                    </Field>
                  </div>
                  <Field label="P6 · Formatos reales de entrada de datos" htmlFor="bb-fmt">
                    <Input
                      id="bb-fmt"
                      value={form.dataFormats}
                      onChange={(e) => setForm({ ...form, dataFormats: e.target.value })}
                    />
                  </Field>
                </div>
              ) : null}

              {step === 'C' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <Field label="P7 · Usuarios internos y perfil digital" htmlFor="bb-users">
                    <Input
                      id="bb-users"
                      value={form.usersSummary}
                      onChange={(e) => setForm({ ...form, usersSummary: e.target.value })}
                    />
                  </Field>
                  <Field label="P8 · Requisitos de seguridad, RGPD y residencia UE" htmlFor="bb-sec">
                    <Textarea
                      id="bb-sec"
                      value={form.securityRequirements}
                      onChange={(e) => setForm({ ...form, securityRequirements: e.target.value })}
                    />
                  </Field>
                  <Field label="P9 · Sponsor interno (mín. 2 h/semana para validar hitos)" htmlFor="bb-owner">
                    <Input
                      id="bb-owner"
                      value={form.internalOwnerCommitment}
                      onChange={(e) => setForm({ ...form, internalOwnerCommitment: e.target.value })}
                    />
                  </Field>
                </div>
              ) : null}

              {step === 'D' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="grid-3">
                    <Field label="P10 · Plazo objetivo (semanas)" htmlFor="bb-weeks">
                      <Input
                        id="bb-weeks"
                        type="number"
                        min={3}
                        max={26}
                        value={form.targetWeeks}
                        onChange={(e) => setForm({ ...form, targetWeeks: Number(e.target.value) })}
                      />
                    </Field>
                    <Field label="P11 · Presupuesto mín. (€)" htmlFor="bb-bmin">
                      <Input
                        id="bb-bmin"
                        type="number"
                        step={1000}
                        value={form.budgetMinEur}
                        onChange={(e) => setForm({ ...form, budgetMinEur: Number(e.target.value) })}
                      />
                    </Field>
                    <Field label="Presupuesto máx. (€)" htmlFor="bb-bmax">
                      <Input
                        id="bb-bmax"
                        type="number"
                        step={1000}
                        value={form.budgetMaxEur}
                        onChange={(e) => setForm({ ...form, budgetMaxEur: Number(e.target.value) })}
                      />
                    </Field>
                  </div>

                  <div className="grid-2">
                    <Field label="P12 · Decisor económico implicado" htmlFor="bb-decider">
                      <Select
                        id="bb-decider"
                        value={form.deciderInvolvement}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            deciderInvolvement: e.target.value as BriefInterviewInput['deciderInvolvement'],
                          })
                        }
                      >
                        <option value="yes_ceo_coo">Sí — CEO / COO bloquea decisión en ≤ 10 días</option>
                        <option value="committee">Comité de dirección interno</option>
                        <option value="exploring">Fase exploratoria de presupuestos</option>
                      </Select>
                    </Field>

                    <Field
                      label="Protocolo Anti-Window-Shopping (Test A/B)"
                      htmlFor="bb-commit"
                    >
                      <Select
                        id="bb-commit"
                        value={form.commitmentMode}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            commitmentMode: e.target.value as BriefInterviewInput['commitmentMode'],
                          })
                        }
                      >
                        <option value="refundable_deposit_300">
                          Variante B: Depósito reembolsable 300 € (descontado del Hito 1)
                        </option>
                        <option value="agenda_lock">
                          Variante A: Compromiso contractual de agenda (sesión decisión 45 min)
                        </option>
                      </Select>
                    </Field>
                  </div>

                  <Alert tone="forest" title="Garantía de Devolución Automática 24 h">
                    Si optas por el depósito de seriedad de 300 €, se descuenta íntegramente del
                    Hito 1 al contratar o se devuelve automáticamente en 24 h si Landu no entrega ≥ 3
                    propuestas válidas dentro de rango.
                  </Alert>
                </div>
              ) : null}

              {statusMsg ? <Alert tone={statusMsg.tone}>{statusMsg.text}</Alert> : null}
            </CardBody>

            <CardFooter>
              <Button variant="ghost" size="sm" onClick={saveLocalDraft}>
                Guardar borrador
              </Button>
              <div style={{ display: 'flex', gap: '8px' }}>
                {step !== 'D' ? (
                  <Button
                    variant="dark"
                    onClick={() =>
                      setStep(step === 'A' ? 'B' : step === 'B' ? 'C' : 'D')
                    }
                  >
                    Siguiente bloque →
                  </Button>
                ) : (
                  <Button variant="primary" onClick={handlePublishBrief} disabled={submitting}>
                    {submitting ? 'Generando pliego ZDR...' : 'Generar & Activar Reto →'}
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>

          {/* RIGHT: LIVE PREVIEW + PAIN SCORE + MILESTONES */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Card>
              <CardHeader
                kicker="Diagnóstico Determinista en Vivo"
                title={generated ? `Pliego ${generated.publicCode}` : 'Previsualización del Pliego'}
                action={
                  <Button size="sm" variant="outline" onClick={downloadMarkdown}>
                    Descargar .md
                  </Button>
                }
              />
              <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <PainScoreGauge score={livePain.painScore} threshold={13} />

                {livePain.hito1AssumptionClause ? (
                  <Alert tone="amber" title="Supuesto Técnico Hito 1 Inyectado Automáticamente">
                    {livePain.hito1AssumptionClause}
                  </Alert>
                ) : null}

                <div
                  className="font-mono"
                  style={{
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px',
                    fontSize: '0.78rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <span>Benchmark España (65–95 €/h):</span>
                  <strong>
                    {livePain.benchmarkEur.low.toLocaleString('es-ES')} € –{' '}
                    {livePain.benchmarkEur.high.toLocaleString('es-ES')} €
                  </strong>
                </div>

                <pre
                  className="font-mono"
                  style={{
                    margin: 0,
                    padding: '14px',
                    background: 'var(--bg-ink)',
                    color: 'var(--ink-inverse)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.74rem',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-wrap',
                    maxHeight: '260px',
                    overflowY: 'auto',
                  }}
                >
                  {liveMarkdown}
                </pre>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <MilestoneStepper
                  milestones={liveMilestones}
                  totalEur={livePain.benchmarkEur.mid}
                />
              </CardBody>
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
}
