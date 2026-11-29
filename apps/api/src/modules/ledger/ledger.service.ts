import crypto from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import type { EscrowWebhookEvent, MilestoneActionDto } from '@landu/contracts';
import {
  addBusinessDays,
  assertValidMilestoneTransition,
  buildDeposit300LedgerTx,
  buildDeposit300RefundLedgerTx,
  buildMilestoneFundingLedgerTx,
  buildMilestoneSettlementLedgerTx,
  buildPartialRefundLedgerTx,
  type EscrowProviderAdapter,
  type LedgerEntryDraft,
  type LedgerTransactionDraft,
  type MilestoneState,
} from '@landu/core';
import { getEnv } from '../../config/env';
import { ESCROW_ADAPTER } from './escrow-adapter.token';

export interface StoredLedgerTransaction {
  id: string;
  idempotencyKey: string;
  externalPspRef: string | null;
  milestoneId: string | null;
  description: string;
  entries: LedgerEntryDraft[];
  createdAt: string;
}

export interface StoredMilestone {
  id: string;
  challengeId: string;
  proposalId: string;
  clientOrgId: string;
  providerOrgId: string;
  milestoneNumber: number;
  weightPct: number;
  title: string;
  amountCents: number;
  state: MilestoneState;
  plannedDueDate: string;
  escrowViban: string | null;
  sepaReference: string | null;
  escrowFundedAt: string | null;
  deliveredAt: string | null;
  silentApprovalDeadlineAt: string | null;
  approvedAt: string | null;
  settledAt: string | null;
  evidenceUrl: string | null;
  disputeOpenedCount: number;
}

export function signEscrowWebhookPayload(
  rawBody: string,
  secret: string = getEnv().JWT_SECRET,
): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

@Injectable()
export class LedgerService {
  private readonly transactionsByKey = new Map<string, StoredLedgerTransaction>();
  private readonly allEntries: Array<LedgerEntryDraft & { transactionId: string }> = [];
  private readonly milestones = new Map<string, StoredMilestone>();
  private readonly orgAdapterOverrides = new Map<string, EscrowProviderAdapter>();

  constructor(
    @Inject(ESCROW_ADAPTER)
    private readonly defaultEscrowAdapter: EscrowProviderAdapter,
    @Optional()
    @Inject('MANGOPAY_ESCROW_ADAPTER')
    private readonly mangopayAdapter?: EscrowProviderAdapter,
  ) {}

  registerOrgEscrowProvider(organizationId: string, provider: 'stripe_connect' | 'mangopay'): void {
    if (provider === 'mangopay' && this.mangopayAdapter) {
      this.orgAdapterOverrides.set(organizationId, this.mangopayAdapter);
    } else {
      this.orgAdapterOverrides.set(organizationId, this.defaultEscrowAdapter);
    }
  }

  getAdapterForOrganization(organizationId?: string): EscrowProviderAdapter {
    if (organizationId && this.orgAdapterOverrides.has(organizationId)) {
      return this.orgAdapterOverrides.get(organizationId)!;
    }
    return this.defaultEscrowAdapter;
  }

  verifyWebhookSignature(rawBody: string, providedSignature: string | undefined): void {
    if (!providedSignature) {
      throw new UnauthorizedException('Missing x-landu-webhook-signature header');
    }
    const expected = signEscrowWebhookPayload(rawBody);
    const a = Buffer.from(providedSignature, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid cryptographic webhook signature');
    }
  }

  private postImmutableTransaction(
    draft: LedgerTransactionDraft,
    meta: { externalPspRef?: string; milestoneId?: string },
  ): { duplicate: boolean; transaction: StoredLedgerTransaction } {
    const existing = this.transactionsByKey.get(draft.idempotencyKey);
    if (existing) {
      return { duplicate: true, transaction: existing };
    }

    const sum = draft.entries.reduce((acc, e) => acc + e.amountCents, 0);
    if (sum !== 0) {
      throw new BadRequestException(
        `Double-entry ledger invariant violation (${draft.idempotencyKey}): sum=${sum} !== 0`,
      );
    }

    const tx: StoredLedgerTransaction = {
      id: crypto.randomUUID(),
      idempotencyKey: draft.idempotencyKey,
      externalPspRef: meta.externalPspRef ?? null,
      milestoneId: meta.milestoneId ?? null,
      description: draft.description,
      entries: draft.entries,
      createdAt: new Date().toISOString(),
    };

    this.transactionsByKey.set(draft.idempotencyKey, tx);
    for (const entry of draft.entries) {
      this.allEntries.push({ ...entry, transactionId: tx.id });
    }
    return { duplicate: false, transaction: tx };
  }

  async initializeProjectMilestones(params: {
    challengeId: string;
    proposalId: string;
    clientOrgId: string;
    providerOrgId: string;
    totalPriceCents: number;
    targetWeeks: number;
  }): Promise<StoredMilestone[]> {
    const weights = [
      { n: 1, pct: 20, title: 'Descubrimiento Técnico, Accesos y Arquitectura Validada' },
      { n: 2, pct: 40, title: 'Desarrollo del Núcleo Funcional IA en Staging UE' },
      { n: 3, pct: 30, title: 'Integración End-to-End, UAT y Documentación' },
      { n: 4, pct: 10, title: 'Puesta en Producción y Estabilidad 15 Días' },
    ];

    const adapter = this.getAdapterForOrganization(params.clientOrgId);
    const created: StoredMilestone[] = [];
    let allocated = 0;

    for (const w of weights) {
      const id = crypto.randomUUID();
      const amountCents =
        w.n === 4
          ? params.totalPriceCents - allocated
          : Math.round((params.totalPriceCents * w.pct) / 100);
      allocated += amountCents;

      const dueDate = new Date();
      dueDate.setUTCDate(dueDate.getUTCDate() + Math.ceil((params.targetWeeks * 7 * w.n) / 4));

      let escrowViban: string | null = null;
      let sepaReference: string | null = null;
      if (w.n === 1) {
        const payIn = await adapter.createMilestoneSepaPayIn({
          milestoneId: id,
          clientWalletId: `wlt_${params.clientOrgId.slice(0, 8)}`,
          amountCents,
          currency: 'EUR',
          idempotencyKey: `payin:${id}`,
        });
        escrowViban = payIn.sepaVirtualIban;
        sepaReference = payIn.sepaReference;
      }

      const ms: StoredMilestone = {
        id,
        challengeId: params.challengeId,
        proposalId: params.proposalId,
        clientOrgId: params.clientOrgId,
        providerOrgId: params.providerOrgId,
        milestoneNumber: w.n,
        weightPct: w.pct,
        title: w.title,
        amountCents,
        state: 'PENDING_FUNDING',
        plannedDueDate: dueDate.toISOString().slice(0, 10),
        escrowViban,
        sepaReference,
        escrowFundedAt: null,
        deliveredAt: null,
        silentApprovalDeadlineAt: null,
        approvedAt: null,
        settledAt: null,
        evidenceUrl: null,
        disputeOpenedCount: 0,
      };
      this.milestones.set(id, ms);
      created.push(ms);
    }

    return created;
  }

  async processEscrowWebhook(event: EscrowWebhookEvent): Promise<{
    duplicate: boolean;
    transaction: StoredLedgerTransaction;
    milestoneState?: MilestoneState;
  }> {
    if (event.type === 'deposit_300_funded') {
      const challengeId = event.challengeId ?? event.eventId;
      const draft = buildDeposit300LedgerTx({
        challengeId,
        clientOrgId: event.clientOrgId,
        amountCents: event.amountCents,
      });
      draft.idempotencyKey = event.idempotencyKey;
      return this.postImmutableTransaction(draft, { externalPspRef: event.externalPspRef });
    }

    if (event.type === 'milestone_sepa_funded') {
      const milestoneId = event.milestoneId;
      if (!milestoneId) {
        throw new BadRequestException('milestoneId is required for milestone_sepa_funded');
      }
      const draft = buildMilestoneFundingLedgerTx({
        milestoneId,
        clientOrgId: event.clientOrgId,
        milestoneAmountCents: event.amountCents,
        applyRefundableDepositCents: event.applyRefundableDepositCents,
      });
      draft.idempotencyKey = event.idempotencyKey;
      const posted = this.postImmutableTransaction(draft, {
        externalPspRef: event.externalPspRef,
        milestoneId,
      });

      const ms = this.milestones.get(milestoneId);
      if (ms && !posted.duplicate) {
        ms.state = assertValidMilestoneTransition(ms.state, 'ESCROW_FUNDED');
        ms.escrowFundedAt = new Date().toISOString();
      }
      return { ...posted, milestoneState: ms?.state };
    }

    // milestone_payout_settled
    const milestoneId = event.milestoneId;
    if (!milestoneId || !event.providerOrgId) {
      throw new BadRequestException(
        'milestoneId and providerOrgId are required for milestone_payout_settled',
      );
    }
    const draft = buildMilestoneSettlementLedgerTx({
      milestoneId,
      clientOrgId: event.clientOrgId,
      providerOrgId: event.providerOrgId,
      milestoneAmountCents: event.amountCents,
    });
    draft.idempotencyKey = event.idempotencyKey;
    const posted = this.postImmutableTransaction(draft, {
      externalPspRef: event.externalPspRef,
      milestoneId,
    });

    const ms = this.milestones.get(milestoneId);
    if (ms && !posted.duplicate) {
      if (ms.state === 'APPROVED' || ms.state === 'AUTO_APPROVED_5D') {
        ms.state = assertValidMilestoneTransition(ms.state, 'SETTLED_90_10');
        ms.settledAt = new Date().toISOString();
      }
    }
    return { ...posted, milestoneState: ms?.state };
  }

  async transitionMilestone(
    dto: MilestoneActionDto,
    now: Date = new Date(),
  ): Promise<{ milestone: StoredMilestone; settlementTx?: StoredLedgerTransaction }> {
    const ms = this.milestones.get(dto.milestoneId);
    if (!ms) {
      throw new NotFoundException(`Milestone ${dto.milestoneId} not found`);
    }

    try {
      switch (dto.action) {
        case 'MARK_IN_PROGRESS': {
          ms.state = assertValidMilestoneTransition(ms.state, 'IN_PROGRESS');
          return { milestone: ms };
        }
        case 'DELIVER_EVIDENCE': {
          ms.state = assertValidMilestoneTransition(ms.state, 'DELIVERED_REVIEW');
          ms.deliveredAt = now.toISOString();
          ms.evidenceUrl = dto.evidenceUrl ?? null;
          ms.silentApprovalDeadlineAt = addBusinessDays(now, 5).toISOString();
          return { milestone: ms };
        }
        case 'APPROVE': {
          ms.state = assertValidMilestoneTransition(ms.state, 'APPROVED');
          ms.approvedAt = now.toISOString();
          const tx = await this.settleApprovedMilestone(ms);
          return { milestone: ms, settlementTx: tx };
        }
        case 'OPEN_DISPUTE_72H': {
          ms.state = assertValidMilestoneTransition(ms.state, 'DISPUTE_72H');
          ms.disputeOpenedCount += 1;
          return { milestone: ms };
        }
        case 'ISSUE_PUNCH_LIST': {
          ms.state = assertValidMilestoneTransition(ms.state, 'PUNCH_LIST');
          return { milestone: ms };
        }
        case 'RESOLVE_PARTIAL_REFUND': {
          ms.state = assertValidMilestoneTransition(ms.state, 'PARTIAL_REFUND');
          const refundCents = dto.clientRefundCents ?? Math.round(ms.amountCents / 2);
          const draft = buildPartialRefundLedgerTx({
            milestoneId: ms.id,
            clientOrgId: ms.clientOrgId,
            providerOrgId: ms.providerOrgId,
            milestoneAmountCents: ms.amountCents,
            clientRefundCents: refundCents,
          });
          const posted = this.postImmutableTransaction(draft, { milestoneId: ms.id });
          ms.settledAt = now.toISOString();
          return { milestone: ms, settlementTx: posted.transaction };
        }
      }
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }

  async autoApproveAndSettleSilent5D(
    milestoneId: string,
    now: Date = new Date(),
  ): Promise<{ milestone: StoredMilestone; settlementTx: StoredLedgerTransaction }> {
    const ms = this.milestones.get(milestoneId);
    if (!ms) {
      throw new NotFoundException(`Milestone ${milestoneId} not found`);
    }
    ms.state = assertValidMilestoneTransition(ms.state, 'AUTO_APPROVED_5D');
    ms.approvedAt = now.toISOString();
    const tx = await this.settleApprovedMilestone(ms);
    return { milestone: ms, settlementTx: tx };
  }

  private async settleApprovedMilestone(ms: StoredMilestone): Promise<StoredLedgerTransaction> {
    const adapter = this.getAdapterForOrganization(ms.clientOrgId);
    const landuFeeCents = Math.round((ms.amountCents * 1000) / 10_000);
    const split = await adapter.releaseMilestoneSplit({
      milestoneId: ms.id,
      clientWalletId: `wlt_${ms.clientOrgId.slice(0, 8)}`,
      providerAccountId: `acct_${ms.providerOrgId.slice(0, 8)}`,
      totalAmountCents: ms.amountCents,
      landuFeeCents,
      idempotencyKey: `settle:${ms.id}`,
    });

    const draft = buildMilestoneSettlementLedgerTx({
      milestoneId: ms.id,
      clientOrgId: ms.clientOrgId,
      providerOrgId: ms.providerOrgId,
      milestoneAmountCents: ms.amountCents,
    });
    const posted = this.postImmutableTransaction(draft, {
      externalPspRef: split.externalTransferId,
      milestoneId: ms.id,
    });

    ms.state = assertValidMilestoneTransition(ms.state, 'SETTLED_90_10');
    ms.settledAt = new Date().toISOString();
    return posted.transaction;
  }

  refundDeposit300(challengeId: string, clientOrgId: string, amountCents = 30_000) {
    const draft = buildDeposit300RefundLedgerTx({ challengeId, clientOrgId, amountCents });
    return this.postImmutableTransaction(draft, { externalPspRef: `ref_dep_${challengeId.slice(0, 8)}` });
  }

  getMilestone(milestoneId: string): StoredMilestone {
    const ms = this.milestones.get(milestoneId);
    if (!ms) throw new NotFoundException(`Milestone ${milestoneId} not found`);
    return ms;
  }

  listMilestonesByChallenge(challengeId: string): StoredMilestone[] {
    return Array.from(this.milestones.values())
      .filter((m) => m.challengeId === challengeId)
      .sort((a, b) => a.milestoneNumber - b.milestoneNumber);
  }

  getTrialBalance() {
    const byAccount: Record<string, number> = {};
    let globalSumCents = 0;
    for (const entry of this.allEntries) {
      byAccount[entry.accountCode] = (byAccount[entry.accountCode] ?? 0) + entry.amountCents;
      globalSumCents += entry.amountCents;
    }
    return {
      transactionCount: this.transactionsByKey.size,
      entryCount: this.allEntries.length,
      globalSumCents,
      balanced: globalSumCents === 0,
      balancesByAccountCents: byAccount,
    };
  }
}
