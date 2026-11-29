import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import type { EscrowProviderAdapter } from '@landu/core';
import { ProductionMangopayVibanAdapter } from '../src/modules/ledger/adapters/mangopay.adapter';
import { ProductionStripeConnectAdapter } from '../src/modules/ledger/escrow-adapter.token';
import { LedgerService } from '../src/modules/ledger/ledger.service';

async function runSharedEscrowContractSuite(adapter: EscrowProviderAdapter) {
  const orgId = crypto.randomUUID();
  const wallet = await adapter.createEscrowWallet({
    organizationId: orgId,
    legalName: 'Industrias Beta S.L.',
    taxId: 'B55667788',
    countryCode: 'ES',
  });
  assert.ok(wallet.walletId.length >= 10);
  assert.ok(wallet.kybUrl.startsWith('https://'));

  const milestoneId = crypto.randomUUID();
  const payIn = await adapter.createMilestoneSepaPayIn({
    milestoneId,
    clientWalletId: wallet.walletId,
    amountCents: 500_000,
    currency: 'EUR',
    idempotencyKey: `payin:${milestoneId}`,
  });
  assert.equal(payIn.pspProvider, adapter.providerName);
  assert.equal(payIn.status, 'awaiting_sepa_transfer');
  assert.ok(payIn.sepaVirtualIban.length >= 16);
  assert.ok(payIn.sepaReference.length >= 6);

  const split = await adapter.releaseMilestoneSplit({
    milestoneId,
    clientWalletId: wallet.walletId,
    providerAccountId: 'prov_acct_01',
    totalAmountCents: 500_000,
    landuFeeCents: 50_000,
    idempotencyKey: `settle:${milestoneId}`,
  });
  assert.equal(split.pspProvider, adapter.providerName);
  assert.equal(split.providerNetCents, 450_000);
  assert.equal(split.landuFeeCents, 50_000);
  assert.equal(split.providerNetCents + split.landuFeeCents, 500_000);
}

test('Identical EscrowProviderAdapter contract suite passes against both StripeConnect and Mangopay vIBAN', async () => {
  const stripe = new ProductionStripeConnectAdapter();
  const mangopay = new ProductionMangopayVibanAdapter();

  await runSharedEscrowContractSuite(stripe);
  await runSharedEscrowContractSuite(mangopay);

  // Zero-downtime feature flag migration per organization
  const ledger = new LedgerService(stripe, mangopay);
  const orgStripe = crypto.randomUUID();
  const orgMangopay = crypto.randomUUID();
  ledger.registerOrgEscrowProvider(orgMangopay, 'mangopay');

  assert.equal(ledger.getAdapterForOrganization(orgStripe).providerName, 'stripe_connect');
  assert.equal(ledger.getAdapterForOrganization(orgMangopay).providerName, 'mangopay');

  const msMangopay = await ledger.initializeProjectMilestones({
    challengeId: crypto.randomUUID(),
    proposalId: crypto.randomUUID(),
    clientOrgId: orgMangopay,
    providerOrgId: crypto.randomUUID(),
    totalPriceCents: 3_000_000,
    targetWeeks: 8,
  });
  assert.ok(msMangopay[0]?.escrowViban?.startsWith('LU2800194006'));
});
