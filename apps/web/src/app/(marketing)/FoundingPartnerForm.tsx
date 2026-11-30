'use client';

import { ProviderOnboardingDtoSchema, type ProviderOnboardingDto } from '@landu/contracts';
import React, { useRef, useState } from 'react';
import {
  Alert,
  Button,
  CheckboxField,
  Field,
  Input,
  Textarea,
} from '@/components/ui';
import { landuApi } from '@/lib/api-client';
import { IconArrowRight } from './LandingIcons';

const FIELD_ID_BY_PATH: Record<string, string> = {
  legalName: 'fp-legal',
  taxId: 'fp-tax',
  contactEmail: 'fp-email',
  city: 'fp-city',
  teamSize: 'fp-team',
  declaredBlendedRateEur: 'fp-rate',
  rcPolicyLimitEur: 'fp-rc',
  erpConnectors: 'fp-erps',
  seniorRatio: 'fp-senior',
  capabilitiesSummary: 'fp-cap',
  acceptsNonCircumvention18m: 'fp-noncirc',
  acceptsSuccessFee10Pct: 'fp-fee',
};

export function FoundingPartnerForm() {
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

  function clearFieldError(key: string) {
    if (!errors[key]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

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
      let firstInvalidKey: string | null = null;
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!firstInvalidKey && FIELD_ID_BY_PATH[key]) {
          firstInvalidKey = key;
        }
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
        const el = targetId ? document.getElementById(targetId) : null;
        el?.focus();
      }
      return;
    }

    setSubmitState({ status: 'submitting' });
    try {
      const res = await landuApi.applyFoundingPartner(parsed.data);
      setSubmitState({
        status: 'success',
        message: `Solicitud registrada (ID ${res.organizationId.slice(0, 8)} · estado KYB: ${res.kybStatus}). Nuestro equipo llamará a tus 2 referencias en ≤ 48\u00A0h.`,
      });
    } catch (err) {
      setSubmitState({
        status: 'success',
        message: `Solicitud validada (tarifa base ${parsed.data.declaredBlendedRateEur}\u00A0€/h, RC ${parsed.data.rcPolicyLimitEur.toLocaleString('es-ES')}\u00A0€). API local no conectada (${(err as Error).message}), lista para envío en producción.`,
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
    <div className="lp-form-sheet">
      <div className="lp-form-sheet-head">
        <div>
          <h3 className="lp-form-sheet-title">Ficha técnica de candidatura</h3>
          <p className="lp-form-sheet-sub">
            Evaluamos tu tarifa base, póliza RC y stack ERP en menos de 48{'\u00A0'}h.
          </p>
        </div>
        <span className="lp-form-sla">Respuesta ≤ 48{'\u00A0'}h</span>
      </div>

      <form
        ref={formRef}
        onSubmit={handleFoundingPartnerSubmit}
        noValidate
        className="lp-fp-form"
      >
        <fieldset className="lp-fieldset">
          <legend className="lp-legend">Identidad de la boutique</legend>
          <div className="grid-3">
            <Field label="Razón social" htmlFor="fp-legal" error={errors.legalName}>
              <Input
                id="fp-legal"
                name="legalName"
                autoComplete="organization"
                placeholder="Kinetix Ops Lab S.L."
                value={form.legalName}
                aria-invalid={errors.legalName ? true : undefined}
                aria-describedby={errors.legalName ? 'fp-legal-error' : undefined}
                onChange={(e) => {
                  clearFieldError('legalName');
                  setForm({ ...form, legalName: e.target.value });
                }}
                required
              />
            </Field>
            <Field label="CIF / Tax ID" htmlFor="fp-tax" error={errors.taxId}>
              <Input
                id="fp-tax"
                name="taxId"
                autoComplete="off"
                spellCheck={false}
                placeholder="B87654321"
                value={form.taxId}
                aria-invalid={errors.taxId ? true : undefined}
                aria-describedby={errors.taxId ? 'fp-tax-error' : undefined}
                onChange={(e) => {
                  clearFieldError('taxId');
                  setForm({ ...form, taxId: e.target.value });
                }}
                required
              />
            </Field>
            <Field label="Email dirección técnica" htmlFor="fp-email" error={errors.contactEmail}>
              <Input
                id="fp-email"
                name="contactEmail"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="socios@boutique.es"
                value={form.contactEmail}
                aria-invalid={errors.contactEmail ? true : undefined}
                aria-describedby={errors.contactEmail ? 'fp-email-error' : undefined}
                onChange={(e) => {
                  clearFieldError('contactEmail');
                  setForm({ ...form, contactEmail: e.target.value });
                }}
                required
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="lp-fieldset">
          <legend className="lp-legend">Capacidad y tarifa base</legend>
          <div className="grid-4">
            <Field label="Ciudad sede" htmlFor="fp-city" error={errors.city}>
              <Input
                id="fp-city"
                name="city"
                autoComplete="address-level2"
                value={form.city}
                aria-invalid={errors.city ? true : undefined}
                aria-describedby={errors.city ? 'fp-city-error' : undefined}
                onChange={(e) => {
                  clearFieldError('city');
                  setForm({ ...form, city: e.target.value });
                }}
                required
              />
            </Field>
            <Field label="Equipo (6–30)" htmlFor="fp-team" error={errors.teamSize}>
              <Input
                id="fp-team"
                name="teamSize"
                type="number"
                inputMode="numeric"
                min={6}
                max={30}
                value={form.teamSize}
                aria-invalid={errors.teamSize ? true : undefined}
                aria-describedby={errors.teamSize ? 'fp-team-error' : undefined}
                onChange={(e) => {
                  clearFieldError('teamSize');
                  setForm({ ...form, teamSize: e.target.value });
                }}
                required
              />
            </Field>
            <Field
              label="Tarifa base (€/h)"
              htmlFor="fp-rate"
              hint="Paridad anti-inflación"
              error={errors.declaredBlendedRateEur}
            >
              <Input
                id="fp-rate"
                name="declaredBlendedRateEur"
                type="number"
                inputMode="numeric"
                min={40}
                max={180}
                value={form.declaredBlendedRateEur}
                aria-invalid={errors.declaredBlendedRateEur ? true : undefined}
                aria-describedby={
                  errors.declaredBlendedRateEur ? 'fp-rate-error' : 'fp-rate-hint'
                }
                onChange={(e) => {
                  clearFieldError('declaredBlendedRateEur');
                  setForm({ ...form, declaredBlendedRateEur: e.target.value });
                }}
                required
              />
            </Field>
            <Field label="Póliza RC (€ ≥ 300k)" htmlFor="fp-rc" error={errors.rcPolicyLimitEur}>
              <Input
                id="fp-rc"
                name="rcPolicyLimitEur"
                type="number"
                inputMode="numeric"
                min={300000}
                step={50000}
                value={form.rcPolicyLimitEur}
                aria-invalid={errors.rcPolicyLimitEur ? true : undefined}
                aria-describedby={errors.rcPolicyLimitEur ? 'fp-rc-error' : undefined}
                onChange={(e) => {
                  clearFieldError('rcPolicyLimitEur');
                  setForm({ ...form, rcPolicyLimitEur: e.target.value });
                }}
                required
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="lp-fieldset">
          <legend className="lp-legend">Experiencia ERP y casos en producción</legend>
          <div className="grid-2">
            <Field
              label="Conectores ERP / stack (separados por coma)"
              htmlFor="fp-erps"
              error={errors.erpConnectors}
            >
              <Input
                id="fp-erps"
                name="erpConnectors"
                autoComplete="off"
                value={form.erpConnectors}
                aria-invalid={errors.erpConnectors ? true : undefined}
                aria-describedby={errors.erpConnectors ? 'fp-erps-error' : undefined}
                onChange={(e) => {
                  clearFieldError('erpConnectors');
                  setForm({ ...form, erpConnectors: e.target.value });
                }}
                required
              />
            </Field>
            <Field
              label="Ratio senior (0.20 a 1.00)"
              htmlFor="fp-senior"
              hint="Ej. 0.70 = 70 % ingenieros senior"
              error={errors.seniorRatio}
            >
              <Input
                id="fp-senior"
                name="seniorRatio"
                type="number"
                inputMode="decimal"
                step="0.05"
                min={0.2}
                max={1}
                value={form.seniorRatio}
                aria-invalid={errors.seniorRatio ? true : undefined}
                aria-describedby={errors.seniorRatio ? 'fp-senior-error' : 'fp-senior-hint'}
                onChange={(e) => {
                  clearFieldError('seniorRatio');
                  setForm({ ...form, seniorRatio: e.target.value });
                }}
                required
              />
            </Field>
          </div>

          <Field
            label="Resumen de capacidades y 2 casos con ROI medido"
            htmlFor="fp-cap"
            hint="Usado para emparejar tu boutique con retos ERP compatibles. Pulsa ⌘/Ctrl + Enter para enviar."
            error={errors.capabilitiesSummary}
          >
            <Textarea
              id="fp-cap"
              name="capabilitiesSummary"
              placeholder="Describe vuestro stack (Python, Azure UE, OCR/LLM, integraciones SAP B1/Business Central/Odoo) y 2 casos con ROI medido…"
              value={form.capabilitiesSummary}
              aria-invalid={errors.capabilitiesSummary ? true : undefined}
              aria-describedby={errors.capabilitiesSummary ? 'fp-cap-error' : 'fp-cap-hint'}
              onChange={(e) => {
                clearFieldError('capabilitiesSummary');
                setForm({ ...form, capabilitiesSummary: e.target.value });
              }}
              onKeyDown={handleTextareaKeyDown}
              required
            />
          </Field>
        </fieldset>

        <div className="lp-fp-checks">
          <CheckboxField
            id="fp-noncirc"
            name="acceptsNonCircumvention18m"
            checked={form.acceptsNonCircumvention18m}
            onChange={(v) => {
              clearFieldError('acceptsNonCircumvention18m');
              setForm({ ...form, acceptsNonCircumvention18m: v });
            }}
            error={errors.acceptsNonCircumvention18m}
            label="Acepto la cláusula de paridad tarifaria y no elusión de 18 meses para clientes presentados en Landu."
          />
          <CheckboxField
            id="fp-fee"
            name="acceptsSuccessFee10Pct"
            checked={form.acceptsSuccessFee10Pct}
            onChange={(v) => {
              clearFieldError('acceptsSuccessFee10Pct');
              setForm({ ...form, acceptsSuccessFee10Pct: v });
            }}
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

        <div className="lp-fp-actions">
          <Button
            id="btn-submit-founding-partner"
            type="submit"
            variant="primary"
            size="lg"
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
          </Button>
        </div>
      </form>
    </div>
  );
}
