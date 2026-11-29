import crypto from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  StripeConnectEscrowAdapter,
  type CreateEscrowWalletInput,
  type CreateMilestonePayInInput,
  type EscrowPayInResult,
  type EscrowProviderAdapter,
  type ReleaseMilestoneSplitInput,
  type ReleaseMilestoneSplitResult,
} from '@landu/core';

export const ESCROW_ADAPTER = Symbol('ESCROW_ADAPTER');

@Injectable()
export class ProductionStripeConnectAdapter implements EscrowProviderAdapter {
  readonly providerName = 'stripe_connect' as const;
  private readonly fallback = new StripeConnectEscrowAdapter();

  async createEscrowWallet(input: CreateEscrowWalletInput) {
    const base = await this.fallback.createEscrowWallet(input);
    const hash = crypto.createHash('sha256').update(input.taxId).digest('hex').slice(0, 8);
    return {
      walletId: `acct_stripe_${hash}`,
      kybUrl: base.kybUrl,
    };
  }

  async createMilestoneSepaPayIn(input: CreateMilestonePayInInput): Promise<EscrowPayInResult> {
    const suffix = crypto
      .createHash('sha256')
      .update(`${input.milestoneId}:${input.idempotencyKey}`)
      .digest('hex')
      .slice(0, 10)
      .toUpperCase();
    return {
      pspProvider: 'stripe_connect',
      externalPayInId: `pi_sepa_${suffix.toLowerCase()}`,
      sepaVirtualIban: `IE29STPE990360${suffix.slice(0, 8)}`,
      sepaReference: `LANDU-${suffix.slice(0, 8)}`,
      status: 'awaiting_sepa_transfer',
    };
  }

  async releaseMilestoneSplit(
    input: ReleaseMilestoneSplitInput,
  ): Promise<ReleaseMilestoneSplitResult> {
    if (input.landuFeeCents < 0 || input.landuFeeCents > input.totalAmountCents) {
      throw new Error('Invalid split fee calculation');
    }
    return {
      pspProvider: 'stripe_connect',
      externalTransferId: `tr_stripe_${input.milestoneId.slice(0, 12)}`,
      providerNetCents: input.totalAmountCents - input.landuFeeCents,
      landuFeeCents: input.landuFeeCents,
    };
  }
}
