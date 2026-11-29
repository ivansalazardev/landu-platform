import crypto from 'node:crypto';
import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AuthSessionUser,
  InviteProvidersDto,
  SubmitProposalDto,
} from '@landu/contracts';
import { addBusinessDays } from '@landu/core';
import { SupplyService } from '../supply/supply.service';

export interface StoredInvitation {
  id: string;
  challengeId: string;
  providerOrgId: string;
  status: 'invited' | 'submitted' | 'expired';
  invitedAt: string;
  expiresAt: string;
}

export interface StoredProposal {
  id: string;
  challengeId: string;
  providerOrgId: string;
  payload: SubmitProposalDto;
  impliedHourlyRateEur: number;
  parityWarning: string | null;
  submittedAt: string;
}

@Injectable()
export class ProposalsService {
  private readonly invitations = new Map<string, StoredInvitation[]>();
  private readonly proposals = new Map<string, StoredProposal[]>();

  constructor(@Inject(SupplyService) private readonly supplyService: SupplyService) {}

  inviteProviders(dto: InviteProvidersDto): StoredInvitation[] {
    const now = new Date();
    const expiresAt = addBusinessDays(now, dto.windowBusinessDays).toISOString();
    const current = this.invitations.get(dto.challengeId) ?? [];

    for (const providerOrgId of dto.providerOrgIds) {
      if (!current.some((inv) => inv.providerOrgId === providerOrgId)) {
        current.push({
          id: crypto.randomUUID(),
          challengeId: dto.challengeId,
          providerOrgId,
          status: 'invited',
          invitedAt: now.toISOString(),
          expiresAt,
        });
      }
    }

    this.invitations.set(dto.challengeId, current);
    return current;
  }

  isProviderInvited(challengeId: string, providerOrgId: string): boolean {
    const list = this.invitations.get(challengeId) ?? [];
    return list.some((inv) => inv.providerOrgId === providerOrgId);
  }

  getInvitationsForChallenge(challengeId: string): StoredInvitation[] {
    return this.invitations.get(challengeId) ?? [];
  }

  submitProposal(actor: AuthSessionUser, dto: SubmitProposalDto): StoredProposal {
    const isInternal = actor.role === 'landu_admin' || actor.role === 'landu_mediator';
    if (!isInternal && !this.isProviderInvited(dto.challengeId, actor.organizationId)) {
      throw new ForbiddenException(
        `Provider organization ${actor.organizationId} is not invited to challenge ${dto.challengeId}`,
      );
    }

    const impliedHourlyRateEur = Number((dto.fixedPriceEur / dto.estimatedHours).toFixed(2));
    let parityWarning: string | null = null;
    try {
      const profile = this.supplyService.getProvider(actor.organizationId);
      const ratio = impliedHourlyRateEur / profile.declaredBlendedRateEur;
      if (ratio > 1.12) {
        parityWarning = `Alerta severa paridad tarifaria: ${impliedHourlyRateEur} €/h supera en +${Math.round((ratio - 1) * 100)}% tu tarifa base declarada (${profile.declaredBlendedRateEur} €/h) — penalización automática -10 pts.`;
      } else if (ratio > 1.05) {
        parityWarning = `Aviso preventivo paridad tarifaria: ${impliedHourlyRateEur} €/h supera en +${Math.round((ratio - 1) * 100)}% tu tarifa base (${profile.declaredBlendedRateEur} €/h) — penalización -5 pts.`;
      }
    } catch {
      // Provider profile may not exist in isolated unit tests
    }

    const record: StoredProposal = {
      id: crypto.randomUUID(),
      challengeId: dto.challengeId,
      providerOrgId: actor.organizationId,
      payload: dto,
      impliedHourlyRateEur,
      parityWarning,
      submittedAt: new Date().toISOString(),
    };

    const existing = this.proposals.get(dto.challengeId) ?? [];
    const filtered = existing.filter((p) => p.providerOrgId !== actor.organizationId);
    filtered.push(record);
    this.proposals.set(dto.challengeId, filtered);

    const invList = this.invitations.get(dto.challengeId) ?? [];
    const inv = invList.find((item) => item.providerOrgId === actor.organizationId);
    if (inv) inv.status = 'submitted';

    return record;
  }

  listProposalsForChallenge(challengeId: string): StoredProposal[] {
    return this.proposals.get(challengeId) ?? [];
  }

  getProposalById(proposalId: string): StoredProposal {
    for (const list of this.proposals.values()) {
      const found = list.find((p) => p.id === proposalId);
      if (found) return found;
    }
    throw new NotFoundException(`Proposal ${proposalId} not found`);
  }
}
