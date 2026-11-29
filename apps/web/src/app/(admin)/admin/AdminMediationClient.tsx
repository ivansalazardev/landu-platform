'use client';

import React, { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  MetricStat,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';

type RoleView = 'landu_mediator' | 'landu_admin' | 'buyer_admin';

export function AdminMediationClient() {
  const [activeRole, setActiveRole] = useState<RoleView>('landu_mediator');
  const [tab, setTab] = useState<'queue' | 'hitl' | 'disputes' | 'hours'>('queue');

  // Challenge queue
  const [challenges, setChallenges] = useState([
    { code: 'LND-2026-042', profile: 'Distribución Industrial (78 emp.)', erp: 'SAP B1', painScore: 19, status: 'qualified_published' },
    { code: 'LND-2026-046', profile: 'Logística Frío (62 emp.)', erp: 'Sage 200', painScore: 15, status: 'pending_ops_review' },
    { code: 'LND-2026-047', profile: 'Retail Regional (22 emp.)', erp: 'Excel', painScore: 9, status: 'blocked_low_pain' },
  ]);

  // HITL Override
  const [delta, setDelta] = useState('1.5');
  const [overrideReason, setOverrideReason] = useState(
    'Confirmada experiencia directa en SAP B1 Service Layer durante auditoría técnica telefónica.',
  );
  const [hitlLog, setHitlLog] = useState<string[]>([]);

  // Dispute 72h Console
  const [disputeState, setDisputeState] = useState<'DISPUTE_72H' | 'PUNCH_LIST' | 'APPROVED' | 'PARTIAL_REFUND'>('DISPUTE_72H');
  const [mediatorNotes, setMediatorNotes] = useState(
    'Contrastado entregable staging contra criterio binario 2.1 del SOW. Falta manejo de líneas con descuento escalonado; plazo subsanación 5 días hábiles.',
  );
  const [disputeAudit, setDisputeAudit] = useState<string[]>([]);

  // Ops Hours Tracker (target <= 7.5h)
  const [hoursLogged, setHoursLogged] = useState(5.25);
  const [hoursDelta, setHoursDelta] = useState('0.75');
  const [hoursPhase, setHoursPhase] = useState<'briefing' | 'matching_qa' | 'top3_hitl' | 'sow_kickoff' | 'milestone_ops' | 'mediation'>('top3_hitl');
  const [hoursNote, setHoursNote] = useState('Revisión HITL de 5 propuestas y validación paridad tarifaria');

  const isAuthorized = activeRole === 'landu_admin' || activeRole === 'landu_mediator';

  async function handleHitlSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericDelta = Number(delta);
    if (overrideReason.trim().length < 10) return;
    setHitlLog((prev) => [
      `[${new Date().toLocaleTimeString('es-ES')}] Delta ${numericDelta >= 0 ? '+' : ''}${numericDelta} pts en Kinetix Ops Lab · Motivo: "${overrideReason.trim()}" (Top 3 publicado)`,
      ...prev,
    ]);
    try {
      await landuApi.overrideScoringHitl('44444444-4444-4444-8444-444444444441', {
        proposalId: '66666666-6666-4666-8666-666666666601',
        humanOverrideDelta: numericDelta,
        reason: overrideReason,
        publishTop3: true,
      });
    } catch {
      // recorded in local audit trail
    }
  }

  async function resolveDispute(verdict: 'PUNCH_LIST' | 'APPROVED' | 'PARTIAL_REFUND') {
    setDisputeState(verdict);
    setDisputeAudit((prev) => [
      `[${new Date().toLocaleTimeString('es-ES')}] Dictamen vinculante ${verdict} emitido por ${activeRole} — "${mediatorNotes}"`,
      ...prev,
    ]);
    try {
      await landuApi.executeMilestoneAction({
        milestoneId: '55555555-5555-4555-8555-555555555502',
        action:
          verdict === 'PUNCH_LIST'
            ? 'ISSUE_PUNCH_LIST'
            : verdict === 'APPROVED'
              ? 'APPROVE'
              : 'RESOLVE_PARTIAL_REFUND',
        notes: mediatorNotes,
      });
    } catch {
      // optimistic local audit trail updated
    }
  }

  async function handleLogHours(e: React.FormEvent) {
    e.preventDefault();
    const add = Number(hoursDelta) || 0;
    const nextTotal = Number((hoursLogged + add).toFixed(2));
    setHoursLogged(nextTotal);
    try {
      await landuApi.logLanduOpsHours({
        challengeId: '44444444-4444-4444-8444-444444444441',
        hoursDelta: add,
        phase: hoursPhase,
        note: hoursNote,
      });
    } catch {
      // updated locally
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
            marginBottom: '22px',
          }}
        >
          <div>
            <span className="kicker">Back-Office Interno Landu · RBAC Estricto</span>
            <h1 className="display-h2" style={{ marginTop: '6px' }}>
              Operaciones, Revisión HITL, Mediación 72h y Control de Horas
            </h1>
          </div>

          <div style={{ width: '260px' }}>
            <Field label="Simulador Rol RBAC (JWT)" htmlFor="adm-role">
              <Select
                id="adm-role"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as RoleView)}
              >
                <option value="landu_mediator">landu_mediator (Autorizado)</option>
                <option value="landu_admin">landu_admin (Autorizado)</option>
                <option value="buyer_admin">buyer_admin (Probar bloqueo 403)</option>
              </Select>
            </Field>
          </div>
        </div>

        {!isAuthorized ? (
          <Alert tone="danger" title="403 Forbidden — Acceso Restringido a landu_admin / landu_mediator">
            Tu rol actual (<code>{activeRole}</code>) no tiene permisos para acceder a la consola de
            operaciones, overrides HITL ni resolución de disputas 72h.
          </Alert>
        ) : (
          <>
            <div className="grid-4" style={{ marginBottom: '22px' }}>
              <Card><CardBody><MetricStat value="1" label="Retos pendientes aprobación" detail="Umbral Pain Score ≥ 13" /></CardBody></Card>
              <Card><CardBody><MetricStat value={disputeState === 'DISPUTE_72H' ? '1' : '0'} label="Disputas 72h abiertas" detail="SLA vinculante ≤ 72h" /></CardBody></Card>
              <Card><CardBody><MetricStat value={`${hoursLogged.toFixed(2)} h`} label="Horas Landu (LND-042)" detail={hoursLogged <= 7.5 ? 'Dentro de meta ≤ 7,5 h' : 'Alerta sobre-esfuerzo'} /></CardBody></Card>
              <Card><CardBody><MetricStat value="0 €" label="Descuadre Libro Mayor" detail="SUM(ledger_entries) == 0" /></CardBody></Card>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <Tabs
                ariaLabel="Módulos Back-Office"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'queue', label: '1. Bandeja Retos (Pain ≥ 13)' },
                  { value: 'hitl', label: '2. Revisión HITL Top 3' },
                  { value: 'disputes', label: '3. Mediación Disputas 72h' },
                  { value: 'hours', label: '4. Horas Ops (Meta ≤ 7,5h)' },
                ]}
              />
            </div>

            {tab === 'queue' ? (
              <Card>
                <CardHeader title="Bandeja de Cualificación Anti-Window-Shopping" />
                <CardBody>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Perfil Anonimizado</th>
                          <th>ERP</th>
                          <th>Pain Score</th>
                          <th>Estado</th>
                          <th>Acción Ops</th>
                        </tr>
                      </thead>
                      <tbody>
                        {challenges.map((c) => (
                          <tr key={c.code}>
                            <td className="font-mono">{c.code}</td>
                            <td>{c.profile}</td>
                            <td>{c.erp}</td>
                            <td>
                              <Badge tone={c.painScore >= 13 ? 'forest' : 'danger'} mono>
                                {c.painScore}/20
                              </Badge>
                            </td>
                            <td>
                              <Badge tone={c.status === 'qualified_published' ? 'forest' : c.status === 'blocked_low_pain' ? 'danger' : 'amber'}>
                                {c.status}
                              </Badge>
                            </td>
                            <td>
                              {c.status === 'pending_ops_review' ? (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() =>
                                    setChallenges((prev) =>
                                      prev.map((item) =>
                                        item.code === c.code
                                          ? { ...item, status: 'qualified_published' }
                                          : item,
                                      ),
                                    )
                                  }
                                >
                                  Aprobar &amp; Invitar Boutiques
                                </Button>
                              ) : (
                                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardBody>
              </Card>
            ) : null}

            {tab === 'hitl' ? (
              <Card>
                <CardHeader
                  kicker="Supervisión Humana Obligatoria (EU AI Act)"
                  title="Ajuste HITL de Puntuación Top 3 con Registro de Delta"
                />
                <CardBody>
                  <form onSubmit={handleHitlSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="grid-2">
                      <Field label="Delta de Ajuste HITL (-15 a +15 pts)" htmlFor="hitl-delta">
                        <Input
                          id="hitl-delta"
                          type="number"
                          step="0.5"
                          min={-15}
                          max={15}
                          value={delta}
                          onChange={(e) => setDelta(e.target.value)}
                        />
                      </Field>
                      <Field label="Propuesta Auditada" htmlFor="hitl-prop">
                        <Input id="hitl-prop" value="Candidato A — Kinetix Ops Lab (91.5 base)" readOnly />
                      </Field>
                    </div>
                    <Field label="Motivo Técnico Auditable (obligatorio)" htmlFor="hitl-reason">
                      <Textarea
                        id="hitl-reason"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                      />
                    </Field>
                    <div>
                      <Button type="submit" variant="primary">
                        Registrar Override HITL &amp; Publicar Top 3
                      </Button>
                    </div>
                  </form>

                  {hitlLog.length > 0 ? (
                    <div style={{ marginTop: '16px' }}>
                      <Alert tone="forest" title="Log de Overrides HITL (trazado con Langfuse)">
                        {hitlLog.map((line, i) => (
                          <div key={i}>{line}</div>
                        ))}
                      </Alert>
                    </div>
                  ) : null}
                </CardBody>
              </Card>
            ) : null}

            {tab === 'disputes' ? (
              <Card>
                <CardHeader
                  kicker="Expediente Disputa · Hito 2 LND-2026-042"
                  title="Consola de Resolución Vinculante 72 Horas"
                  action={
                    <Badge tone={disputeState === 'DISPUTE_72H' ? 'danger' : 'forest'} mono>
                      {disputeState}
                    </Badge>
                  }
                />
                <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <Alert tone="amber" title="Incidencia abierta por Cliente (Reloj Silencio Positivo 5d pausado)">
                    Cliente reporta que el pipeline OCR en staging no aplica descuentos escalonados
                    en líneas de pedido PDF según criterio binario 2.1 del SOW.
                  </Alert>

                  <Field label="Dictamen Técnico Motivado del Mediador" htmlFor="disp-notes">
                    <Textarea
                      id="disp-notes"
                      value={mediatorNotes}
                      onChange={(e) => setMediatorNotes(e.target.value)}
                    />
                  </Field>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    <Button variant="dark" onClick={() => resolveDispute('PUNCH_LIST')}>
                      Emitir PUNCH_LIST (Subsanar 5–10d)
                    </Button>
                    <Button variant="primary" onClick={() => resolveDispute('APPROVED')}>
                      Dictamen Favorable Proveedor (APPROVED)
                    </Button>
                    <Button variant="danger" onClick={() => resolveDispute('PARTIAL_REFUND')}>
                      Resolución Ordenada (PARTIAL_REFUND)
                    </Button>
                  </div>

                  {disputeAudit.length > 0 ? (
                    <Alert tone="forest" title="Resolución Trazada en BD">
                      {disputeAudit.map((entry, idx) => (
                        <div key={idx}>{entry}</div>
                      ))}
                    </Alert>
                  ) : null}
                </CardBody>
              </Card>
            ) : null}

            {tab === 'hours' ? (
              <Card>
                <CardHeader
                  kicker="Contabilidad de la Innovación · Unit Economics"
                  title="Registro de landu_hours_spent (Meta V1 ≤ 7,5 h / proyecto)"
                  action={
                    <Badge tone={hoursLogged <= 7.5 ? 'forest' : 'danger'} mono>
                      {hoursLogged.toFixed(2)} h / 7.50 h
                    </Badge>
                  }
                />
                <CardBody>
                  <form onSubmit={handleLogHours} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="grid-3">
                      <Field label="Fase SOP" htmlFor="hr-phase">
                        <Select
                          id="hr-phase"
                          value={hoursPhase}
                          onChange={(e) => setHoursPhase(e.target.value as typeof hoursPhase)}
                        >
                          <option value="briefing">1. Briefing &amp; Cualificación (meta 0,75h)</option>
                          <option value="matching_qa">2. Matching &amp; Q&amp;A (meta 0,50h)</option>
                          <option value="top3_hitl">3. Auditoría HITL Top 3 (meta 1,50h)</option>
                          <option value="sow_kickoff">4. Cierre SOW &amp; Kick-off (meta 1,25h)</option>
                          <option value="milestone_ops">5. Seguimiento 4 Hitos (meta 2,50h)</option>
                          <option value="mediation">6. Mediación 72h (reserva 1,00h)</option>
                        </Select>
                      </Field>
                      <Field label="Horas invertidas (+)" htmlFor="hr-delta">
                        <Input
                          id="hr-delta"
                          type="number"
                          step="0.25"
                          min="0.25"
                          max="8"
                          value={hoursDelta}
                          onChange={(e) => setHoursDelta(e.target.value)}
                        />
                      </Field>
                      <Field label="Nota operativa" htmlFor="hr-note">
                        <Input
                          id="hr-note"
                          value={hoursNote}
                          onChange={(e) => setHoursNote(e.target.value)}
                        />
                      </Field>
                    </div>
                    <div>
                      <Button type="submit" variant="primary">
                        Registrar Horas en LND-2026-042
                      </Button>
                    </div>
                  </form>
                </CardBody>
              </Card>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
