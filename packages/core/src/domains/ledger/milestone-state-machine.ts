export type MilestoneState =
  | 'PENDING_FUNDING'
  | 'ESCROW_FUNDED'
  | 'IN_PROGRESS'
  | 'DELIVERED_REVIEW'
  | 'APPROVED'
  | 'AUTO_APPROVED_5D'
  | 'DISPUTE_72H'
  | 'PUNCH_LIST'
  | 'PARTIAL_REFUND'
  | 'SETTLED_90_10';

const ALLOWED_TRANSITIONS: Record<MilestoneState, readonly MilestoneState[]> = {
  PENDING_FUNDING: ['ESCROW_FUNDED'],
  ESCROW_FUNDED: ['IN_PROGRESS'],
  IN_PROGRESS: ['DELIVERED_REVIEW'],
  DELIVERED_REVIEW: ['APPROVED', 'AUTO_APPROVED_5D', 'DISPUTE_72H'],
  DISPUTE_72H: ['PUNCH_LIST', 'APPROVED', 'PARTIAL_REFUND'],
  PUNCH_LIST: ['DELIVERED_REVIEW'],
  APPROVED: ['SETTLED_90_10'],
  AUTO_APPROVED_5D: ['SETTLED_90_10'],
  PARTIAL_REFUND: [],
  SETTLED_90_10: [],
};

export function assertValidMilestoneTransition(
  from: MilestoneState,
  to: MilestoneState,
): MilestoneState {
  const allowed = ALLOWED_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new Error(`Invalid milestone state transition: ${from} -> ${to}`);
  }
  return to;
}

/**
 * Adds N business days (Mon-Fri) to compute the exact legal deadline for
 * Landu's 5-business-day Silent Positive Acceptance clause.
 */
export function addBusinessDays(start: Date, businessDays: number): Date {
  const result = new Date(start.getTime());
  let added = 0;
  while (added < businessDays) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return result;
}

export interface LedgerEntryDraft {
  accountCode:
    | 'PSP_ESCROW_CASH'
    | 'CLIENT_ESCROW_LIABILITY'
    | 'CLIENT_DEPOSIT_300_LIABILITY'
    | 'PROVIDER_PAYABLE_90'
    | 'LANDU_COMMISSION_REVENUE';
  organizationId?: string;
  /** Positive = Debit, Negative = Credit (in EUR cents). Must sum to 0 per transaction. */
  amountCents: number;
}

export interface LedgerTransactionDraft {
  idempotencyKey: string;
  description: string;
  entries: LedgerEntryDraft[];
}

function assertBalanced(tx: LedgerTransactionDraft): LedgerTransactionDraft {
  const sum = tx.entries.reduce((acc, e) => acc + e.amountCents, 0);
  if (sum !== 0) {
    throw new Error(`Unbalanced double-entry transaction (${tx.idempotencyKey}): sum=${sum}`);
  }
  return tx;
}

/**
 * Generates balanced double-entry postings when the client funds a milestone via SEPA vIBAN,
 * optionally applying the 300 EUR refundable seriousness deposit to Milestone 1.
 */
export function buildMilestoneFundingLedgerTx(params: {
  milestoneId: string;
  clientOrgId: string;
  milestoneAmountCents: number;
  applyRefundableDepositCents?: number;
}): LedgerTransactionDraft {
  const depositApplied = params.applyRefundableDepositCents ?? 0;
  if (depositApplied < 0 || depositApplied > params.milestoneAmountCents) {
    throw new Error('Invalid refundable deposit offset amount');
  }
  const cashTransferCents = params.milestoneAmountCents - depositApplied;
  const entries: LedgerEntryDraft[] = [];

  if (cashTransferCents > 0) {
    entries.push({
      accountCode: 'PSP_ESCROW_CASH',
      amountCents: cashTransferCents,
    });
  }
  if (depositApplied > 0) {
    entries.push({
      accountCode: 'CLIENT_DEPOSIT_300_LIABILITY',
      organizationId: params.clientOrgId,
      amountCents: depositApplied,
    });
  }
  entries.push({
    accountCode: 'CLIENT_ESCROW_LIABILITY',
    organizationId: params.clientOrgId,
    amountCents: -params.milestoneAmountCents,
  });

  return assertBalanced({
    idempotencyKey: `fund:${params.milestoneId}`,
    description: `Escrow funding for milestone ${params.milestoneId}`,
    entries,
  });
}

/**
 * Generates balanced 90/10 settlement postings when a milestone is approved
 * (either manually or via 5-business-day Silent Positive Acceptance).
 */
export function buildMilestoneSettlementLedgerTx(params: {
  milestoneId: string;
  clientOrgId: string;
  providerOrgId: string;
  milestoneAmountCents: number;
  takeRateBps?: number; // default 1000 bps = 10.00%
}): LedgerTransactionDraft {
  const bps = params.takeRateBps ?? 1000;
  const landuFeeCents = Math.round((params.milestoneAmountCents * bps) / 10_000);
  const providerPayoutCents = params.milestoneAmountCents - landuFeeCents;

  return assertBalanced({
    idempotencyKey: `settle:${params.milestoneId}`,
    description: `90/10 settlement for approved milestone ${params.milestoneId}`,
    entries: [
      {
        accountCode: 'CLIENT_ESCROW_LIABILITY',
        organizationId: params.clientOrgId,
        amountCents: params.milestoneAmountCents,
      },
      {
        accountCode: 'PROVIDER_PAYABLE_90',
        organizationId: params.providerOrgId,
        amountCents: -providerPayoutCents,
      },
      {
        accountCode: 'LANDU_COMMISSION_REVENUE',
        amountCents: -landuFeeCents,
      },
    ],
  });
}

/**
 * Generates balanced double-entry postings for the 300 EUR refundable anti-window-shopping deposit.
 */
export function buildDeposit300LedgerTx(params: {
  challengeId: string;
  clientOrgId: string;
  amountCents?: number;
}): LedgerTransactionDraft {
  const amount = params.amountCents ?? 30_000;
  if (amount <= 0) {
    throw new Error('Deposit amount must be positive');
  }
  return assertBalanced({
    idempotencyKey: `deposit300:${params.challengeId}`,
    description: `Refundable seriousness deposit for challenge ${params.challengeId}`,
    entries: [
      {
        accountCode: 'PSP_ESCROW_CASH',
        amountCents: amount,
      },
      {
        accountCode: 'CLIENT_DEPOSIT_300_LIABILITY',
        organizationId: params.clientOrgId,
        amountCents: -amount,
      },
    ],
  });
}

/**
 * Generates balanced double-entry postings for automatic 24h refund of the 300 EUR deposit
 * when Landu cannot deliver >= 3 valid proposals within budget/scope.
 */
export function buildDeposit300RefundLedgerTx(params: {
  challengeId: string;
  clientOrgId: string;
  amountCents?: number;
}): LedgerTransactionDraft {
  const amount = params.amountCents ?? 30_000;
  if (amount <= 0) {
    throw new Error('Refund amount must be positive');
  }
  return assertBalanced({
    idempotencyKey: `deposit300-refund:${params.challengeId}`,
    description: `24h automatic refund of seriousness deposit for challenge ${params.challengeId}`,
    entries: [
      {
        accountCode: 'CLIENT_DEPOSIT_300_LIABILITY',
        organizationId: params.clientOrgId,
        amountCents: amount,
      },
      {
        accountCode: 'PSP_ESCROW_CASH',
        amountCents: -amount,
      },
    ],
  });
}

/**
 * Generates balanced double-entry postings for a mediated partial refund resolution.
 */
export function buildPartialRefundLedgerTx(params: {
  milestoneId: string;
  clientOrgId: string;
  providerOrgId: string;
  milestoneAmountCents: number;
  clientRefundCents: number;
  takeRateBps?: number;
}): LedgerTransactionDraft {
  if (params.clientRefundCents < 0 || params.clientRefundCents > params.milestoneAmountCents) {
    throw new Error('Invalid partial refund amount');
  }
  const releasedCents = params.milestoneAmountCents - params.clientRefundCents;
  const bps = params.takeRateBps ?? 1000;
  const landuFeeCents = Math.round((releasedCents * bps) / 10_000);
  const providerPayoutCents = releasedCents - landuFeeCents;

  const entries: LedgerEntryDraft[] = [
    {
      accountCode: 'CLIENT_ESCROW_LIABILITY',
      organizationId: params.clientOrgId,
      amountCents: params.milestoneAmountCents,
    },
  ];
  if (params.clientRefundCents > 0) {
    entries.push({
      accountCode: 'PSP_ESCROW_CASH',
      amountCents: -params.clientRefundCents,
    });
  }
  if (providerPayoutCents > 0) {
    entries.push({
      accountCode: 'PROVIDER_PAYABLE_90',
      organizationId: params.providerOrgId,
      amountCents: -providerPayoutCents,
    });
  }
  if (landuFeeCents > 0) {
    entries.push({
      accountCode: 'LANDU_COMMISSION_REVENUE',
      amountCents: -landuFeeCents,
    });
  }

  return assertBalanced({
    idempotencyKey: `partial-refund:${params.milestoneId}`,
    description: `Mediated partial refund resolution for milestone ${params.milestoneId}`,
    entries,
  });
}

