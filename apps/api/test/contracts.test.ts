import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createApiApp } from '../src/main';

test('ContractsModule renders MSA/SOW PDF with SHA-256, activates Milestone 1 SEPA vIBAN on eIDAS webhook, and emits VeriFactu 10% + VAT invoice', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const challengeId = crypto.randomUUID();
    const proposalId = crypto.randomUUID();
    const clientOrgId = crypto.randomUUID();
    const providerOrgId = crypto.randomUUID();

    // 1. Create SOW PDF envelope
    const envRes = await app.inject({
      method: 'POST',
      url: '/contracts/sow/envelope',
      payload: {
        challengeId,
        winningProposalId: proposalId,
        clientOrgId,
        providerOrgId,
        totalPriceCents: 2_600_000,
        targetWeeks: 8,
      },
    });
    assert.equal(envRes.statusCode, 201);
    const env = envRes.json() as {
      eidasEnvelopeId: string;
      pdfSha256: string;
      pdfBytesBase64: string;
      pdfStorageKey: string;
    };
    assert.equal(env.pdfSha256.length, 64);
    assert.ok(Buffer.from(env.pdfBytesBase64, 'base64').toString('utf8').startsWith('%PDF-1.4'));
    assert.ok(env.pdfStorageKey.includes('landu-eu-frankfurt'));

    // 2. eIDAS signature completed webhook archives PDF & triggers Milestone 1 SEPA vIBAN PayIn
    const hookRes = await app.inject({
      method: 'POST',
      url: '/contracts/eidas/webhook',
      payload: { envelopeId: env.eidasEnvelopeId },
    });
    assert.equal(hookRes.statusCode, 201);
    const hookBody = hookRes.json() as {
      sepaVirtualIban: string;
      contract: { status: string; activatedMilestones: Array<{ id: string; amountCents: number }> };
    };
    assert.equal(hookBody.contract.status, 'executed');
    assert.equal(hookBody.contract.activatedMilestones.length, 4);
    assert.ok(hookBody.sepaVirtualIban.startsWith('IE29STPE'));

    // 3. Emit VeriFactu 10% + 21% IVA invoice for Hito 1 (520,000 cents -> 52,000 net + 10,920 VAT = 62,920 total)
    const invRes = await app.inject({
      method: 'POST',
      url: '/contracts/invoices/commission',
      payload: {
        milestoneId: hookBody.contract.activatedMilestones[0]!.id,
        providerOrgId,
        milestoneAmountCents: 520_000,
      },
    });
    assert.equal(invRes.statusCode, 201);
    const inv = invRes.json() as {
      commissionNetCents: number;
      vatCents: number;
      totalCents: number;
      verifactuChainHash: string;
    };
    assert.equal(inv.commissionNetCents, 52_000);
    assert.equal(inv.vatCents, 10_920);
    assert.equal(inv.totalCents, 62_920);
    assert.equal(inv.verifactuChainHash.length, 64);
  } finally {
    await app.close();
  }
});
