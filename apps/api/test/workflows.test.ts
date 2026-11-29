import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { ProductionStripeConnectAdapter } from '../src/modules/ledger/escrow-adapter.token';
import { LedgerService } from '../src/modules/ledger/ledger.service';
import { ProposalsService } from '../src/modules/proposals/proposals.service';
import { SupplyService } from '../src/modules/supply/supply.service';
import { WorkflowsService } from '../src/modules/workflows/workflows.service';

test('WorkflowsService executes 72h reminder and exact 5-business-day Silent Positive Approval -> SETTLED_90_10', async () => {
  const ledger = new LedgerService(new ProductionStripeConnectAdapter());
  const proposals = new ProposalsService(new SupplyService());
  const workflows = new WorkflowsService(ledger, proposals);

  const challengeId = crypto.randomUUID();
  const clientOrgId = crypto.randomUUID();
  const providerOrgId = crypto.randomUUID();

  const [ms1] = await ledger.initializeProjectMilestones({
    challengeId,
    proposalId: crypto.randomUUID(),
    clientOrgId,
    providerOrgId,
    totalPriceCents: 2_500_000,
    targetWeeks: 8,
  });

  await ledger.processEscrowWebhook({
    eventId: 'evt_wf_1',
    provider: 'stripe_connect',
    type: 'milestone_sepa_funded',
    idempotencyKey: `fund:${ms1!.id}`,
    milestoneId: ms1!.id,
    clientOrgId,
    amountCents: ms1!.amountCents,
    applyRefundableDepositCents: 0,
    externalPspRef: 'pi_wf_1',
  });
  await ledger.transitionMilestone({ milestoneId: ms1!.id, action: 'MARK_IN_PROGRESS' });

  // Delivered on Friday 2026-11-27T10:00:00Z -> 5 business days = Friday 2026-12-04T10:00:00Z
  const deliveredAt = new Date('2026-11-27T10:00:00Z');
  await ledger.transitionMilestone(
    { milestoneId: ms1!.id, action: 'DELIVER_EVIDENCE', evidenceUrl: 'https://r2.landu.eu/m1.pdf' },
    deliveredAt,
  );
  workflows.scheduleSilentPositiveApproval({ milestoneId: ms1!.id, deliveredAt });

  // Advance simulated clock +72h -> reminder fires, milestone still DELIVERED_REVIEW
  await workflows.runDueJobs(new Date('2026-11-30T11:00:00Z'));
  assert.equal(ledger.getMilestone(ms1!.id).state, 'DELIVERED_REVIEW');
  assert.equal(workflows.getNotifications().length, 1);

  // Advance simulated clock to Day 4 business day -> still DELIVERED_REVIEW
  await workflows.runDueJobs(new Date('2026-12-03T18:00:00Z'));
  assert.equal(ledger.getMilestone(ms1!.id).state, 'DELIVERED_REVIEW');

  // Advance simulated clock to exact 5th business day -> AUTO_APPROVED_5D -> SETTLED_90_10
  await workflows.runDueJobs(new Date('2026-12-04T10:00:00Z'));
  assert.equal(ledger.getMilestone(ms1!.id).state, 'SETTLED_90_10');
  assert.equal(ledger.getTrialBalance().globalSumCents, 0);
});

test('WorkflowsService cancels Silent Approval timer immediately on DISPUTE_72H and auto-refunds 300 EUR deposit in 24h when < 3 proposals', async () => {
  const ledger = new LedgerService(new ProductionStripeConnectAdapter());
  const proposals = new ProposalsService(new SupplyService());
  const workflows = new WorkflowsService(ledger, proposals);

  const challengeId = crypto.randomUUID();
  const clientOrgId = crypto.randomUUID();
  const providerOrgId = crypto.randomUUID();

  // 1. Test dispute cancellation
  const [ms1] = await ledger.initializeProjectMilestones({
    challengeId,
    proposalId: crypto.randomUUID(),
    clientOrgId,
    providerOrgId,
    totalPriceCents: 2_000_000,
    targetWeeks: 8,
  });
  await ledger.processEscrowWebhook({
    eventId: 'evt_wf_2',
    provider: 'stripe_connect',
    type: 'milestone_sepa_funded',
    idempotencyKey: `fund:${ms1!.id}`,
    milestoneId: ms1!.id,
    clientOrgId,
    amountCents: ms1!.amountCents,
    applyRefundableDepositCents: 0,
    externalPspRef: 'pi_wf_2',
  });
  await ledger.transitionMilestone({ milestoneId: ms1!.id, action: 'MARK_IN_PROGRESS' });
  const deliveredAt = new Date('2026-11-27T10:00:00Z');
  await ledger.transitionMilestone(
    { milestoneId: ms1!.id, action: 'DELIVER_EVIDENCE' },
    deliveredAt,
  );
  workflows.scheduleSilentPositiveApproval({ milestoneId: ms1!.id, deliveredAt });

  // Client opens dispute on Day 2 -> cancel timers
  await ledger.transitionMilestone({
    milestoneId: ms1!.id,
    action: 'OPEN_DISPUTE_72H',
    notes: 'Falta integración con cola de errores SAP',
  });
  const cancelled = workflows.cancelSilentApprovalForDispute(ms1!.id);
  assert.equal(cancelled, 2);

  // Advance past 5 business days -> MUST stay DISPUTE_72H (never auto-settled)
  await workflows.runDueJobs(new Date('2026-12-10T10:00:00Z'));
  assert.equal(ledger.getMilestone(ms1!.id).state, 'DISPUTE_72H');

  // 2. Test 24h automatic 300 EUR deposit refund when < 3 proposals received
  const depChallengeId = crypto.randomUUID();
  await ledger.processEscrowWebhook({
    eventId: 'evt_dep_refund_case',
    provider: 'stripe_connect',
    type: 'deposit_300_funded',
    idempotencyKey: `deposit300:${depChallengeId}`,
    challengeId: depChallengeId,
    clientOrgId,
    amountCents: 30_000,
    applyRefundableDepositCents: 0,
    externalPspRef: 'pi_dep_ref',
  });
  workflows.scheduleProposalWindow({
    challengeId: depChallengeId,
    clientOrgId,
    hasDeposit300: true,
    startedAt: new Date('2026-11-02T09:00:00Z'),
  });
  // Day 3 Ops alert (< 4 proposals) + Day 5 window close (< 3 proposals -> schedule 24h refund)
  await workflows.runDueJobs(new Date('2026-11-09T09:00:00Z'));
  // +24h -> auto-refund executes
  await workflows.runDueJobs(new Date('2026-11-10T09:00:00Z'));

  const trial = ledger.getTrialBalance();
  assert.equal(trial.globalSumCents, 0);
  assert.equal(trial.balancesByAccountCents.CLIENT_DEPOSIT_300_LIABILITY, 0);
});
