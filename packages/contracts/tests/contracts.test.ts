import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BriefInterviewInputSchema,
  EscrowWebhookEventSchema,
  ProviderOnboardingDtoSchema,
  SubmitProposalDtoSchema,
} from '../src/index.js';

test('ProviderOnboardingDtoSchema enforces 6-30 team size, >=300k RC insurance, and 18m non-circumvention', () => {
  const valid = ProviderOnboardingDtoSchema.parse({
    legalName: 'Kinetix Ops Lab S.L.',
    taxId: 'B87654321',
    city: 'Madrid',
    contactEmail: 'founders@kinetix-ops.es',
    teamSize: 14,
    seniorRatio: 0.72,
    declaredBlendedRateEur: 73,
    rcPolicyLimitEur: 500_000,
    rcInsuranceVerified: true,
    verticalIds: ['automation-ai-es'],
    erpConnectors: ['SAP Business One', 'Odoo'],
    quarterlyCapacitySlots: 2,
    capabilitiesSummary: 'Boutique especializada en integración ERP, OCR documental e IA aplicada en UE.',
    references: [
      {
        clientCompanySector: 'Distribución industrial Madrid',
        contactName: 'Carlos M.',
        contactPhone: '+34 600 111 222',
        projectSummary: 'Automatización de 150 pedidos diarios PDF contra SAP B1.',
        verified: true,
      },
      {
        clientCompanySector: 'Logística alimentaria Valencia',
        contactName: 'Elena R.',
        contactPhone: '+34 600 333 444',
        projectSummary: 'Conciliación automática de albaranes y alertas en staging UE.',
        verified: true,
      },
    ],
    acceptsNonCircumvention18m: true,
    acceptsSuccessFee10Pct: true,
  });

  assert.equal(valid.teamSize, 14);
  assert.throws(() =>
    ProviderOnboardingDtoSchema.parse({
      ...valid,
      rcPolicyLimitEur: 100_000,
    }),
  );
});

test('SubmitProposalDtoSchema requires 4 milestones summing to exactly 100%', () => {
  const base = {
    challengeId: '11111111-1111-4111-8111-111111111111',
    architectureApproach:
      'Pipeline Python desplegado en Azure EU con extracción documental OCR/LLM y conector idempotente a SAP Business One.',
    milestonesPlan: [
      { number: 1, weightPct: 20, deliveryWeek: 2, binaryDeliverable: 'Arquitectura validada y acceso sandbox SAP B1.' },
      { number: 2, weightPct: 40, deliveryWeek: 5, binaryDeliverable: 'Pipeline OCR/LLM operativo en staging UE.' },
      { number: 3, weightPct: 30, deliveryWeek: 7, binaryDeliverable: 'Integración E2E y UAT aprobada por negocio.' },
      { number: 4, weightPct: 10, deliveryWeek: 8, binaryDeliverable: 'Producción 15 días estable y transferencia documental.' },
    ],
    fixedPriceEur: 26_000,
    estimatedHours: 350,
    monthlyRunCostEur: 190,
    teamAllocations: [
      { role: 'Tech Lead', namedProfile: 'Ana G.', yearsExperience: 9, dedicationPct: 40, hours: 120 },
      { role: 'AI Engineer', namedProfile: 'Luis P.', yearsExperience: 6, dedicationPct: 80, hours: 230 },
    ],
    verifiedCaseStudies: [
      'Automatización pedidos PDF -> SAP B1 en distribuidora 80 empleados (ROI 4 meses).',
      'Pipeline extracción albaranes en fabricante industrial con <1% error.',
    ],
    riskMatrixAndPlanB:
      'Si SAP B1 on-premise carece de Service Layer activa, desplegamos agente puente HTTPS con cola de reintentos en Hito 1.',
    deliveryWeeks: 8,
    warrantyWeeks: 8,
    acceptsEscrow: true,
    kickoffAvailableInDays: 7,
  };

  assert.equal(SubmitProposalDtoSchema.parse(base).fixedPriceEur, 26_000);
  assert.throws(() =>
    SubmitProposalDtoSchema.parse({
      ...base,
      milestonesPlan: base.milestonesPlan.map((m, idx) => (idx === 3 ? { ...m, weightPct: 20 } : m)),
    }),
  );
});

test('BriefInterviewInputSchema and EscrowWebhookEventSchema validate end-to-end payloads', () => {
  const brief = BriefInterviewInputSchema.parse({
    companySectorProfile: 'Distribución Industrial España (78 emp.)',
    manualProcessPain: 'Recepción manual de 140 pedidos PDF diarios grabados uno a uno en SAP B1.',
    quantifiedCostText: '3 administrativos 28h/semana (~6.200 EUR/mes) y 4,5% errores.',
    successKpiText: 'Procesar 90% pedidos en <90 segundos con <1,5% revisión humana.',
    erpSystem: 'SAP Business One',
    infraMode: 'onprem_unknown',
    apiConfirmed: false,
    dataFormats: 'PDFs desestructurados y adjuntos email',
    usersSummary: '6 administrativos y 1 director de operaciones',
    securityRequirements: 'RGPD UE con inferencia Zero Data Retention',
    internalOwnerCommitment: 'Director de Operaciones 3h/semana',
    targetWeeks: 8,
    budgetMinEur: 20_000,
    budgetMaxEur: 35_000,
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'refundable_deposit_300',
  });
  assert.equal(brief.verticalId, 'automation-ai-es');

  const evt = EscrowWebhookEventSchema.parse({
    eventId: 'evt_001',
    provider: 'stripe_connect',
    type: 'milestone_sepa_funded',
    idempotencyKey: 'fund:ms-001',
    milestoneId: '22222222-2222-4222-8222-222222222222',
    clientOrgId: '33333333-3333-4333-8333-333333333333',
    amountCents: 500_000,
    applyRefundableDepositCents: 30_000,
    externalPspRef: 'pi_sepa_001',
  });
  assert.equal(evt.amountCents, 500_000);
});
