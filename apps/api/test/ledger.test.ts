import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { signEscrowWebhookPayload } from '../src/modules/ledger/ledger.service';
import { createApiApp } from '../src/main';

test('LedgerModule verifies webhook signatures, deduplicates 3x replays into 1 tx, and keeps global ledger sum == 0 across deposit + Hito 1 + 90/10 split', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const challengeId = crypto.randomUUID();
    const proposalId = crypto.randomUUID();
    const clientOrgId = crypto.randomUUID();
    const providerOrgId = crypto.randomUUID();

    // 1. Initialize 4 milestones (20/40/30/10) for a 25,000 EUR project (H1 = 5,000 EUR = 500,000 cents)
    const initRes = await app.inject({
      method: 'POST',
      url: '/ledger/milestones/init',
      payload: {
        challengeId,
        proposalId,
        clientOrgId,
        providerOrgId,
        totalPriceCents: 2_500_000,
        targetWeeks: 8,
      },
    });
    assert.equal(initRes.statusCode, 201);
    const milestones = initRes.json() as Array<{
      id: string;
      milestoneNumber: number;
      amountCents: number;
      escrowViban: string | null;
    }>;
    assert.equal(milestones.length, 4);
    const h1 = milestones[0]!;
    assert.equal(h1.amountCents, 500_000);
    assert.ok(h1.escrowViban?.startsWith('IE29STPE'));

    // 2. Unsigned/invalid webhook MUST be rejected with 401
    const badWebhook = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: { 'x-landu-webhook-signature': 'invalid-sig' },
      payload: { eventId: 'evt_bad' },
    });
    assert.equal(badWebhook.statusCode, 401);

    // 3. Post 300 EUR refundable deposit webhook (replay 3 times -> EXACTLY 1 tx)
    const depositPayload = {
      eventId: 'evt_dep_300',
      provider: 'stripe_connect',
      type: 'deposit_300_funded',
      idempotencyKey: `deposit300:${challengeId}`,
      challengeId,
      clientOrgId,
      amountCents: 30_000,
      applyRefundableDepositCents: 0,
      externalPspRef: 'pi_dep_300',
    };
    const depSig = signEscrowWebhookPayload(JSON.stringify(depositPayload));
    const dep1 = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: { 'x-landu-webhook-signature': depSig },
      payload: depositPayload,
    });
    const dep2 = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: { 'x-landu-webhook-signature': depSig },
      payload: depositPayload,
    });
    const dep3 = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: { 'x-landu-webhook-signature': depSig },
      payload: depositPayload,
    });
    assert.equal(dep1.statusCode, 201);
    assert.equal((dep1.json() as { duplicate: boolean }).duplicate, false);
    assert.equal((dep2.json() as { duplicate: boolean }).duplicate, true);
    assert.equal((dep3.json() as { duplicate: boolean }).duplicate, true);

    // 4. Fund Hito 1 (500,000 cents offsetting 30,000 cents deposit -> 470,000 cash + 30,000 deposit)
    const fundPayload = {
      eventId: 'evt_fund_h1',
      provider: 'stripe_connect',
      type: 'milestone_sepa_funded',
      idempotencyKey: `fund:${h1.id}`,
      milestoneId: h1.id,
      clientOrgId,
      amountCents: 500_000,
      applyRefundableDepositCents: 30_000,
      externalPspRef: 'pi_sepa_h1',
    };
    const fundRes = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: { 'x-landu-webhook-signature': signEscrowWebhookPayload(JSON.stringify(fundPayload)) },
      payload: fundPayload,
    });
    assert.equal(fundRes.statusCode, 201);
    assert.equal((fundRes.json() as { milestoneState: string }).milestoneState, 'ESCROW_FUNDED');

    // 5. Illegal skip transition (ESCROW_FUNDED -> APPROVE) MUST return 400
    const badTransition = await app.inject({
      method: 'POST',
      url: `/ledger/milestones/${h1.id}/transition`,
      payload: { action: 'APPROVE' },
    });
    assert.equal(badTransition.statusCode, 400);

    // 6. Legal flow: ESCROW_FUNDED -> IN_PROGRESS -> DELIVERED_REVIEW -> APPROVED -> SETTLED_90_10
    assert.equal(
      (
        await app.inject({
          method: 'POST',
          url: `/ledger/milestones/${h1.id}/transition`,
          payload: { action: 'MARK_IN_PROGRESS' },
        })
      ).statusCode,
      201,
    );
    const deliverRes = await app.inject({
      method: 'POST',
      url: `/ledger/milestones/${h1.id}/transition`,
      payload: { action: 'DELIVER_EVIDENCE', evidenceUrl: 'https://r2.landu.eu/evidences/h1.pdf' },
    });
    assert.equal(deliverRes.statusCode, 201);
    assert.ok(
      (deliverRes.json() as { milestone: { silentApprovalDeadlineAt: string } }).milestone.silentApprovalDeadlineAt,
    );

    const approveRes = await app.inject({
      method: 'POST',
      url: `/ledger/milestones/${h1.id}/transition`,
      payload: { action: 'APPROVE' },
    });
    assert.equal(approveRes.statusCode, 201);
    assert.equal((approveRes.json() as { milestone: { state: string } }).milestone.state, 'SETTLED_90_10');

    // 7. Audit Trial Balance: EXACTLY 3 transactions (deposit + funding + 90/10 settlement) and global sum == 0
    const auditRes = await app.inject({ method: 'GET', url: '/ledger/audit/trial-balance' });
    assert.equal(auditRes.statusCode, 200);
    const audit = auditRes.json() as {
      transactionCount: number;
      globalSumCents: number;
      balanced: boolean;
      balancesByAccountCents: Record<string, number>;
    };
    assert.equal(audit.transactionCount, 3);
    assert.equal(audit.globalSumCents, 0);
    assert.equal(audit.balanced, true);
    assert.equal(audit.balancesByAccountCents.PROVIDER_PAYABLE_90, -450_000);
    assert.equal(audit.balancesByAccountCents.LANDU_COMMISSION_REVENUE, -50_000);
    assert.equal(audit.balancesByAccountCents.CLIENT_DEPOSIT_300_LIABILITY, 0);
  } finally {
    await app.close();
  }
});
