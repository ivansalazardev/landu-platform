import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTOMATION_AI_ES_PACK } from '../src/domains/briefing/packs/automation-ai-es.pack.js';
import { StandardizedBriefSchema } from '../src/domains/briefing/vertical-pack.schema.js';
import {
  computeBayesianHistoryScore,
  evaluateProposal,
  sanitizeForBlindScoring,
  selectTop3Proposals,
  type ProposalSubmission,
} from '../src/domains/scoring/top3-engine.js';
import {
  addBusinessDays,
  assertValidMilestoneTransition,
  buildDeposit300LedgerTx,
  buildDeposit300RefundLedgerTx,
  buildMilestoneFundingLedgerTx,
  buildMilestoneSettlementLedgerTx,
  buildPartialRefundLedgerTx,
} from '../src/domains/ledger/milestone-state-machine.js';
import { calculatePainScore } from '../src/domains/briefing/pain-score.js';
import {
  MangopayVibanEscrowAdapter,
  StripeConnectEscrowAdapter,
} from '../src/domains/ledger/escrow-adapter.js';

const sampleBrief = StandardizedBriefSchema.parse({
  publicCode: 'LND-2026-042',
  verticalId: 'automation-ai-es',
  anonymizedCompanyProfile: 'Distribución Industrial España (78 emp.)',
  painScore: 17,
  budgetMaxEur: 30_000,
  targetWeeks: 8,
  erpSystem: 'SAP Business One',
  apiConfirmed: false,
  mustHaveScope: ['Extracción OCR/LLM pedidos PDF', 'Integración SAP B1 con cola de excepción'],
  explicitExclusions: ['App móvil comercial'],
  commitmentMode: 'refundable_deposit_300',
});

test('Bayesian Cold-Start caps new providers at 20/25 and rewards repeat on-platform execution', () => {
  const newProvider = computeBayesianHistoryScore({
    providerId: 'p-new',
    declaredBlendedRateEur: 70,
    referenceAuditScoreMax20: 20,
    completedLanduProjects: 0,
    averageLanduScoreMax25: 0,
  });
  assert.equal(newProvider, 20);

  const repeatProvider = computeBayesianHistoryScore({
    providerId: 'p-repeat',
    declaredBlendedRateEur: 70,
    referenceAuditScoreMax20: 20,
    completedLanduProjects: 3,
    averageLanduScoreMax25: 25,
  });
  assert.equal(repeatProvider, 23);
  assert.ok(repeatProvider > newProvider);
});

test('Top 3 Engine applies Hard Knock-Outs, detects 10% commission inflation, and ranks Top 3', () => {
  const baseProposals: ProposalSubmission[] = [
    {
      proposalId: 'prop-best',
      provider: {
        providerId: 'prov-kinetix',
        declaredBlendedRateEur: 73,
        referenceAuditScoreMax20: 19,
        completedLanduProjects: 3,
        averageLanduScoreMax25: 24.5,
      },
      fixedPriceEur: 26_000,
      estimatedHours: 350, // 74.29 EUR/h -> within 5% parity
      monthlyRunCostEur: 190,
      deliveryWeeks: 8,
      warrantyWeeks: 8,
      acceptsEscrow: true,
      includesNamedSeniorTeam: true,
      architectureSummary: 'Pipeline Python UE + conector SAP B1',
      llmScores: { technicalFitMax35: 33, viabilityBaseMax25: 23, clarityAndRiskMax15: 13.5 },
    },
    {
      proposalId: 'prop-inflated',
      provider: {
        providerId: 'prov-inflator',
        declaredBlendedRateEur: 70,
        referenceAuditScoreMax20: 18,
        completedLanduProjects: 0,
        averageLanduScoreMax25: 0,
      },
      fixedPriceEur: 28_000,
      estimatedHours: 340, // 82.35 EUR/h -> +17.6% inflation (>12% severe penalty -10 pts)
      monthlyRunCostEur: 200,
      deliveryWeeks: 8,
      warrantyWeeks: 6,
      acceptsEscrow: true,
      includesNamedSeniorTeam: true,
      architectureSummary: 'Solución estándar IA',
      llmScores: { technicalFitMax35: 30, viabilityBaseMax25: 22, clarityAndRiskMax15: 12 },
    },
    {
      proposalId: 'prop-ko-budget',
      provider: {
        providerId: 'prov-overpriced',
        declaredBlendedRateEur: 95,
        referenceAuditScoreMax20: 18,
        completedLanduProjects: 1,
        averageLanduScoreMax25: 22,
      },
      fixedPriceEur: 42_000, // > 120% of 30,000 EUR -> KO-1
      estimatedHours: 440,
      monthlyRunCostEur: 300,
      deliveryWeeks: 9,
      warrantyWeeks: 6,
      acceptsEscrow: true,
      includesNamedSeniorTeam: true,
      architectureSummary: 'Arquitectura Enterprise',
      llmScores: { technicalFitMax35: 34, viabilityBaseMax25: 20, clarityAndRiskMax15: 14 },
    },
  ];

  const inflatedEval = evaluateProposal(baseProposals[1]!, sampleBrief, AUTOMATION_AI_ES_PACK);
  assert.equal(inflatedEval.parityPenaltyPoints, 10);
  assert.equal(inflatedEval.breakdown.netViability, 12);

  const { top3, rejected } = selectTop3Proposals(baseProposals, sampleBrief, AUTOMATION_AI_ES_PACK);
  assert.equal(top3.length, 2);
  assert.equal(top3[0]?.proposalId, 'prop-best');
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0]?.proposalId, 'prop-ko-budget');
  assert.equal(rejected[0]?.knockoutPassed, false);
});

test('Blind scoring sanitizer strips email, phone, and URL leakage before LLM evaluation', () => {
  const raw = 'Contactar en juan@agencia-top.es o +34 612 345 678 y ver https://agencia-top.es/casos';
  const clean = sanitizeForBlindScoring(raw);
  assert.ok(!clean.includes('juan@agencia-top.es'));
  assert.ok(!clean.includes('612 345 678'));
  assert.ok(!clean.includes('https://agencia-top.es'));
});

test('Milestone State Machine enforces legal paths, 5-business-day silent approval, and zero-sum 90/10 Ledger', async () => {
  assert.equal(assertValidMilestoneTransition('DELIVERED_REVIEW', 'AUTO_APPROVED_5D'), 'AUTO_APPROVED_5D');
  assert.throws(() => assertValidMilestoneTransition('PENDING_FUNDING', 'SETTLED_90_10'));

  // Friday 2026-11-27 + 5 business days = Friday 2026-12-04
  const deadline = addBusinessDays(new Date('2026-11-27T10:00:00Z'), 5);
  assert.equal(deadline.toISOString().slice(0, 10), '2026-12-04');

  // Fund Hito 1 (5,000 EUR = 500,000 cents) offsetting 300 EUR refundable deposit
  const fundTx = buildMilestoneFundingLedgerTx({
    milestoneId: 'ms-1',
    clientOrgId: 'org-client',
    milestoneAmountCents: 500_000,
    applyRefundableDepositCents: 30_000,
  });
  assert.equal(
    fundTx.entries.reduce((s, e) => s + e.amountCents, 0),
    0,
  );
  assert.equal(fundTx.entries.find((e) => e.accountCode === 'PSP_ESCROW_CASH')?.amountCents, 470_000);

  // Settle 90/10 split (4,500 EUR provider + 500 EUR Landu revenue)
  const settleTx = buildMilestoneSettlementLedgerTx({
    milestoneId: 'ms-1',
    clientOrgId: 'org-client',
    providerOrgId: 'org-prov',
    milestoneAmountCents: 500_000,
  });
  assert.equal(
    settleTx.entries.reduce((s, e) => s + e.amountCents, 0),
    0,
  );
  assert.equal(settleTx.entries.find((e) => e.accountCode === 'PROVIDER_PAYABLE_90')?.amountCents, -450_000);
  assert.equal(settleTx.entries.find((e) => e.accountCode === 'LANDU_COMMISSION_REVENUE')?.amountCents, -50_000);

  // Escrow adapter swappability (Stripe Connect -> Mangopay vIBAN)
  const stripe = new StripeConnectEscrowAdapter();
  const mangopay = new MangopayVibanEscrowAdapter();
  const p1 = await stripe.createMilestoneSepaPayIn({
    milestoneId: 'ms-1',
    clientWalletId: 'w-1',
    amountCents: 470_000,
    currency: 'EUR',
    idempotencyKey: 'payin:ms-1',
  });
  const p2 = await mangopay.createMilestoneSepaPayIn({
    milestoneId: 'ms-1',
    clientWalletId: 'w-1',
    amountCents: 470_000,
    currency: 'EUR',
    idempotencyKey: 'payin:ms-1',
  });
  assert.equal(p1.pspProvider, 'stripe_connect');
  assert.equal(p2.pspProvider, 'mangopay');
});

test('calculatePainScore computes deterministic 0-20 score and injects Hito 1 clause when API unconfirmed', () => {
  const result = calculatePainScore({
    quantifiedCostText: '3 administrativos dedicando 28 h/semana (6.200 EUR/mes) y 4,5% errores',
    successKpiText: 'Automatizar 90% de pedidos PDF en < 90 segundos con < 1,5% error',
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'refundable_deposit_300',
    apiConfirmed: false,
    budgetMinEur: 20_000,
    budgetMaxEur: 35_000,
    erpSystem: 'SAP Business One',
  });

  assert.equal(result.painScore, 20);
  assert.equal(result.qualified, true);
  assert.equal(result.requiresHito1AssumptionClause, true);
  assert.ok(result.hito1AssumptionClause?.includes('SAP Business One'));
});

test('Deposit 300 EUR, 24h auto-refund, and mediated partial refund maintain zero-sum invariant', () => {
  const dep = buildDeposit300LedgerTx({ challengeId: 'ch-1', clientOrgId: 'org-c' });
  assert.equal(dep.entries.reduce((s, e) => s + e.amountCents, 0), 0);

  const refund = buildDeposit300RefundLedgerTx({ challengeId: 'ch-1', clientOrgId: 'org-c' });
  assert.equal(refund.entries.reduce((s, e) => s + e.amountCents, 0), 0);

  const partial = buildPartialRefundLedgerTx({
    milestoneId: 'ms-2',
    clientOrgId: 'org-c',
    providerOrgId: 'org-p',
    milestoneAmountCents: 1_000_000,
    clientRefundCents: 400_000,
  });
  assert.equal(partial.entries.reduce((s, e) => s + e.amountCents, 0), 0);
  assert.equal(partial.entries.find((e) => e.accountCode === 'PROVIDER_PAYABLE_90')?.amountCents, -540_000);
  assert.equal(partial.entries.find((e) => e.accountCode === 'LANDU_COMMISSION_REVENUE')?.amountCents, -60_000);
});

