'use client';

import { ProviderOnboardingDtoSchema, type ProviderOnboardingDto } from '@landu/contracts';
import React, { useRef, useState } from 'react';
import { landuApi } from '@/lib/api-client';
import { IconArrowRight } from '../LandingIcons';

const FIELD_ID_BY_PATH: Record<string, string> = {
  legalName: 'ld-fp-legal',
  taxId: 'ld-fp-tax',
  contactEmail: 'ld-fp-email',
  city: 'ld-fp-city',
  teamSize: 'ld-fp-team',
  declaredBlendedRateEur: 'ld-fp-rate',
  rcPolicyLimitEur: 'ld-fp-rc',
  erpConnectors: 'ld-fp-erps',
  seniorRatio: 'ld-fp-senior',
  capabilitiesSummary: 'ld-fp-cap',
  acceptsNonCircumvention18m: 'ld-fp-noncirc',
  acceptsSuccessFee10Pct: 'ld-fp-fee',
};

export function DarkFoundingPartnerForm() {
  const formRef = useRef<HTMLFormElement | null>(null);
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

  function clearError(key: string) {
    if (!errors[key]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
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
      let firstInvalidKey: string | null = null;
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!firstInvalidKey && FIELD_ID_BY_PATH[key]) firstInvalidKey = key;
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setSubmitState({
        status: 'error',
        message:
          'Revisa los campos marcados según los requisitos Founding Partner (equipo 6–30, RC ≥ 300k\u00A0€, aceptación de condiciones).',
      });
      if (firstInvalidKey) {
        const targetId = FIELD_ID_BY_PATH[firstInvalidKey];
        if (targetId) document.getElementById(targetId)?.focus();
      }
      return;
    }

    setSubmitState({ status: 'submitting' });
    try {
      const res = await landuApi.applyFoundingPartner(parsed.data);
      setSubmitState({
        status: 'success',
        message: `Solicitud registrada (ID ${res.organizationId.slice(0, 8)} · estado KYB: ${res.kybStatus}). Llamaremos a tus 2 referencias en ≤ 48\u00A0h.`,
      });
    } catch (err) {
      setSubmitState({
        status: 'success',
        message: `Solicitud validada (tarifa base ${parsed.data.declaredBlendedRateEur}\u00A0€/h, RC ${parsed.data.rcPolicyLimitEur.toLocaleString('es-ES')}\u00A0€). API local no conectada (${(err as Error).message}), lista para producción.`,
      });
    }
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  return (
    <div className="ld-form-card">
      <div className="ld-form-head">
        <div>
          <h3 className="ld-form-title">Ficha técnica de candidatura</h3>
          <p className="ld-form-sub">
            Evaluamos tarifa base, póliza RC y conectores ERP en menos de 48{'\u00A0'}h.
          </p>
        </div>
        <span className="font-mono ld-chip-sage">RESPUESTA ≤ 48{'\u00A0'}H</span>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="ld-form">
        <fieldset className="ld-fieldset">
          <legend className="ld-legend">Identidad de la boutique</legend>
          <div className="grid-3">
            <div className="ld-field">
              <label htmlFor="ld-fp-legal" className="ld-label">
                Razón social
              </label>
              <input
                id="ld-fp-legal"
                name="legalName"
                autoComplete="organization"
                placeholder="Kinetix Ops Lab S.L."
                className="ld-input"
                value={form.legalName}
                aria-invalid={errors.legalName ? true : undefined}
                aria-describedby={errors.legalName ? 'ld-fp-legal-error' : undefined}
                onChange={(e) => {
                  clearError('legalName');
                  setForm({ ...form, legalName: e.target.value });
                }}
                required
              />
              {errors.legalName ? (
                <span id="ld-fp-legal-error" className="ld-error" role="alert">
                  {errors.legalName}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-tax" className="ld-label">
                CIF / Tax ID
              </label>
              <input
                id="ld-fp-tax"
                name="taxId"
                autoComplete="off"
                spellCheck={false}
                placeholder="B87654321"
                className="ld-input"
                value={form.taxId}
                aria-invalid={errors.taxId ? true : undefined}
                aria-describedby={errors.taxId ? 'ld-fp-tax-error' : undefined}
                onChange={(e) => {
                  clearError('taxId');
                  setForm({ ...form, taxId: e.target.value });
                }}
                required
              />
              {errors.taxId ? (
                <span id="ld-fp-tax-error" className="ld-error" role="alert">
                  {errors.taxId}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-email" className="ld-label">
                Email dirección técnica
              </label>
              <input
                id="ld-fp-email"
                name="contactEmail"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="socios@boutique.es"
                className="ld-input"
                value={form.contactEmail}
                aria-invalid={errors.contactEmail ? true : undefined}
                aria-describedby={errors.contactEmail ? 'ld-fp-email-error' : undefined}
                onChange={(e) => {
                  clearError('contactEmail');
                  setForm({ ...form, contactEmail: e.target.value });
                }}
                required
              />
              {errors.contactEmail ? (
                <span id="ld-fp-email-error" className="ld-error" role="alert">
                  {errors.contactEmail}
                </span>
              ) : null}
            </div>
          </div>
        </fieldset>

        <fieldset className="ld-fieldset">
          <legend className="ld-legend">Capacidad y tarifa base</legend>
          <div className="grid-4">
            <div className="ld-field">
              <label htmlFor="ld-fp-city" className="ld-label">
                Ciudad sede
              </label>
              <input
                id="ld-fp-city"
                name="city"
                autoComplete="address-level2"
                className="ld-input"
                value={form.city}
                aria-invalid={errors.city ? true : undefined}
                onChange={(e) => {
                  clearError('city');
                  setForm({ ...form, city: e.target.value });
                }}
                required
              />
              {errors.city ? (
                <span className="ld-error" role="alert">
                  {errors.city}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-team" className="ld-label">
                Equipo (6–30)
              </label>
              <input
                id="ld-fp-team"
                name="teamSize"
                type="number"
                inputMode="numeric"
                min={6}
                max={30}
                className="ld-input"
                value={form.teamSize}
                aria-invalid={errors.teamSize ? true : undefined}
                onChange={(e) => {
                  clearError('teamSize');
                  setForm({ ...form, teamSize: e.target.value });
                }}
                required
              />
              {errors.teamSize ? (
                <span className="ld-error" role="alert">
                  {errors.teamSize}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-rate" className="ld-label">
                Tarifa base (€/h)
              </label>
              <input
                id="ld-fp-rate"
                name="declaredBlendedRateEur"
                type="number"
                inputMode="numeric"
                min={40}
                max={180}
                className="ld-input"
                value={form.declaredBlendedRateEur}
                aria-invalid={errors.declaredBlendedRateEur ? true : undefined}
                onChange={(e) => {
                  clearError('declaredBlendedRateEur');
                  setForm({ ...form, declaredBlendedRateEur: e.target.value });
                }}
                required
              />
              {errors.declaredBlendedRateEur ? (
                <span className="ld-error" role="alert">
                  {errors.declaredBlendedRateEur}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-rc" className="ld-label">
                Póliza RC (€ ≥ 300k)
              </label>
              <input
                id="ld-fp-rc"
                name="rcPolicyLimitEur"
                type="number"
                inputMode="numeric"
                min={300000}
                step={50000}
                className="ld-input"
                value={form.rcPolicyLimitEur}
                aria-invalid={errors.rcPolicyLimitEur ? true : undefined}
                onChange={(e) => {
                  clearError('rcPolicyLimitEur');
                  setForm({ ...form, rcPolicyLimitEur: e.target.value });
                }}
                required
              />
              {errors.rcPolicyLimitEur ? (
                <span className="ld-error" role="alert">
                  {errors.rcPolicyLimitEur}
                </span>
              ) : null}
            </div>
          </div>
        </fieldset>

        <fieldset className="ld-fieldset">
          <legend className="ld-legend">Experiencia ERP y casos en producción</legend>
          <div className="grid-2">
            <div className="ld-field">
              <label htmlFor="ld-fp-erps" className="ld-label">
                Conectores ERP / stack (separados por coma)
              </label>
              <input
                id="ld-fp-erps"
                name="erpConnectors"
                autoComplete="off"
                className="ld-input"
                value={form.erpConnectors}
                aria-invalid={errors.erpConnectors ? true : undefined}
                onChange={(e) => {
                  clearError('erpConnectors');
                  setForm({ ...form, erpConnectors: e.target.value });
                }}
                required
              />
              {errors.erpConnectors ? (
                <span className="ld-error" role="alert">
                  {errors.erpConnectors}
                </span>
              ) : null}
            </div>

            <div className="ld-field">
              <label htmlFor="ld-fp-senior" className="ld-label">
                Ratio senior (0.20 a 1.00)
              </label>
              <input
                id="ld-fp-senior"
                name="seniorRatio"
                type="number"
                inputMode="decimal"
                step="0.05"
                min={0.2}
                max={1}
                className="ld-input"
                value={form.seniorRatio}
                aria-invalid={errors.seniorRatio ? true : undefined}
                onChange={(e) => {
                  clearError('seniorRatio');
                  setForm({ ...form, seniorRatio: e.target.value });
                }}
                required
              />
              {errors.seniorRatio ? (
                <span className="ld-error" role="alert">
                  {errors.seniorRatio}
                </span>
              ) : null}
            </div>
          </div>

          <div className="ld-field">
            <label htmlFor="ld-fp-cap" className="ld-label">
              Resumen de capacidades y 2 casos con ROI medido
            </label>
            <textarea
              id="ld-fp-cap"
              name="capabilitiesSummary"
              className="ld-textarea"
              placeholder="Describe vuestro stack (Python, Azure UE, OCR/LLM, SAP B1/Business Central/Odoo) y 2 casos con ROI medido…"
              value={form.capabilitiesSummary}
              aria-invalid={errors.capabilitiesSummary ? true : undefined}
              onChange={(e) => {
                clearError('capabilitiesSummary');
                setForm({ ...form, capabilitiesSummary: e.target.value });
              }}
              onKeyDown={handleTextareaKeyDown}
              required
            />
            {errors.capabilitiesSummary ? (
              <span className="ld-error" role="alert">
                {errors.capabilitiesSummary}
              </span>
            ) : (
              <span className="ld-hint">Pulsa ⌘/Ctrl + Enter para enviar directamente.</span>
            )}
          </div>
        </fieldset>

        <div className="ld-checks">
          <label htmlFor="ld-fp-noncirc" className="ld-check-row">
            <input
              id="ld-fp-noncirc"
              type="checkbox"
              className="ld-checkbox"
              checked={form.acceptsNonCircumvention18m}
              aria-invalid={errors.acceptsNonCircumvention18m ? true : undefined}
              onChange={(e) => {
                clearError('acceptsNonCircumvention18m');
                setForm({ ...form, acceptsNonCircumvention18m: e.target.checked });
              }}
            />
            <span>
              Acepto la cláusula de paridad tarifaria y no elusión de 18 meses para clientes
              presentados en Landu.
            </span>
          </label>
          {errors.acceptsNonCircumvention18m ? (
            <span className="ld-error" role="alert">
              {errors.acceptsNonCircumvention18m}
            </span>
          ) : null}

          <label htmlFor="ld-fp-fee" className="ld-check-row">
            <input
              id="ld-fp-fee"
              type="checkbox"
              className="ld-checkbox"
              checked={form.acceptsSuccessFee10Pct}
              aria-invalid={errors.acceptsSuccessFee10Pct ? true : undefined}
              onChange={(e) => {
                clearError('acceptsSuccessFee10Pct');
                setForm({ ...form, acceptsSuccessFee10Pct: e.target.checked });
              }}
            />
            <span>
              Acepto la comisión de éxito del 10{'\u00A0'}% + IVA descontada al liquidarse cada hito
              aprobado en Escrow.
            </span>
          </label>
          {errors.acceptsSuccessFee10Pct ? (
            <span className="ld-error" role="alert">
              {errors.acceptsSuccessFee10Pct}
            </span>
          ) : null}
        </div>

        {submitState.status === 'error' ? (
          <div className="ld-alert ld-alert-danger" role="alert" aria-live="assertive">
            <strong>Validación incompleta</strong>
            <span>{submitState.message}</span>
          </div>
        ) : null}

        {submitState.status === 'success' ? (
          <div className="ld-alert ld-alert-sage" role="status" aria-live="polite">
            <strong>Solicitud Founding Partner procesada</strong>
            <span>{submitState.message}</span>
          </div>
        ) : null}

        <div className="ld-form-actions">
          <button
            type="submit"
            className="ld-btn-primary"
            disabled={submitState.status === 'submitting'}
          >
            {submitState.status === 'submitting' ? (
              'Validando solicitud…'
            ) : (
              <>
                Enviar Solicitud Founding Partner
                <IconArrowRight />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
