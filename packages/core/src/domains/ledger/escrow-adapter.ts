/**
 * Provider-agnostic Escrow Adapter abstraction.
 * Allows Landu to launch Phase A (Months 1-4) on Stripe Connect in 48h
 * and migrate seamlessly to Mangopay vIBAN in Phase B (Month 5+) with zero domain code changes.
 */

export interface CreateEscrowWalletInput {
  organizationId: string;
  legalName: string;
  taxId: string;
  countryCode: string;
}

export interface CreateMilestonePayInInput {
  milestoneId: string;
  clientWalletId: string;
  amountCents: number;
  currency: 'EUR';
  idempotencyKey: string;
}

export interface EscrowPayInResult {
  pspProvider: 'stripe_connect' | 'mangopay';
  externalPayInId: string;
  sepaVirtualIban: string;
  sepaReference: string;
  status: 'awaiting_sepa_transfer' | 'funded';
}

export interface ReleaseMilestoneSplitInput {
  milestoneId: string;
  clientWalletId: string;
  providerAccountId: string;
  totalAmountCents: number;
  landuFeeCents: number;
  idempotencyKey: string;
}

export interface ReleaseMilestoneSplitResult {
  pspProvider: 'stripe_connect' | 'mangopay';
  externalTransferId: string;
  providerNetCents: number;
  landuFeeCents: number;
}

export interface EscrowProviderAdapter {
  readonly providerName: 'stripe_connect' | 'mangopay';
  createEscrowWallet(input: CreateEscrowWalletInput): Promise<{ walletId: string; kybUrl: string }>;
  createMilestoneSepaPayIn(input: CreateMilestonePayInInput): Promise<EscrowPayInResult>;
  releaseMilestoneSplit(input: ReleaseMilestoneSplitInput): Promise<ReleaseMilestoneSplitResult>;
}

/**
 * Phase A MVP Adapter (Stripe Connect SEPA Bank Transfers — fast 48h KYB).
 */
export class StripeConnectEscrowAdapter implements EscrowProviderAdapter {
  readonly providerName = 'stripe_connect' as const;

  async createEscrowWallet(input: CreateEscrowWalletInput) {
    return {
      walletId: `acct_stripe_${input.organizationId.slice(0, 8)}`,
      kybUrl: `https://connect.stripe.com/setup/e/${input.organizationId}`,
    };
  }

  async createMilestoneSepaPayIn(input: CreateMilestonePayInInput): Promise<EscrowPayInResult> {
    return {
      pspProvider: this.providerName,
      externalPayInId: `pi_sepa_${input.milestoneId}`,
      sepaVirtualIban: 'IE29STPE0000000000042001',
      sepaReference: `LANDU-${input.milestoneId.slice(0, 8).toUpperCase()}`,
      status: 'awaiting_sepa_transfer',
    };
  }

  async releaseMilestoneSplit(input: ReleaseMilestoneSplitInput): Promise<ReleaseMilestoneSplitResult> {
    return {
      pspProvider: this.providerName,
      externalTransferId: `tr_stripe_${input.milestoneId}`,
      providerNetCents: input.totalAmountCents - input.landuFeeCents,
      landuFeeCents: input.landuFeeCents,
    };
  }
}

/**
 * Phase B Scale Adapter (Mangopay Regulated EMI vIBAN Escrow — unlimited retention & lower SEPA cost).
 */
export class MangopayVibanEscrowAdapter implements EscrowProviderAdapter {
  readonly providerName = 'mangopay' as const;

  async createEscrowWallet(input: CreateEscrowWalletInput) {
    return {
      walletId: `wlt_mp_${input.organizationId.slice(0, 8)}`,
      kybUrl: `https://hub.mangopay.com/kyb/${input.organizationId}`,
    };
  }

  async createMilestoneSepaPayIn(input: CreateMilestonePayInInput): Promise<EscrowPayInResult> {
    return {
      pspProvider: this.providerName,
      externalPayInId: `mp_payin_${input.milestoneId}`,
      sepaVirtualIban: 'LU280019400644750000',
      sepaReference: `LND-MP-${input.milestoneId.slice(0, 8).toUpperCase()}`,
      status: 'awaiting_sepa_transfer',
    };
  }

  async releaseMilestoneSplit(input: ReleaseMilestoneSplitInput): Promise<ReleaseMilestoneSplitResult> {
    return {
      pspProvider: this.providerName,
      externalTransferId: `mp_trf_${input.milestoneId}`,
      providerNetCents: input.totalAmountCents - input.landuFeeCents,
      landuFeeCents: input.landuFeeCents,
    };
  }
}
