import crypto from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AuthSessionUser,
  KybStatus,
  MemberRole,
  RegisterOrganizationDto,
  UpdateKybStatusDto,
} from '@landu/contracts';

export interface OrganizationRecord {
  id: string;
  type: 'client' | 'provider' | 'landu_internal';
  legalName: string;
  taxId: string;
  countryCode: string;
  employeeBand?: string;
  kybStatus: KybStatus;
  externalPspAccountId?: string;
  rcInsuranceVerified: boolean;
  rcPolicyLimitEur?: number;
  createdAt: string;
}

export interface MembershipRecord {
  id: string;
  userId: string;
  organizationId: string;
  role: MemberRole;
}

@Injectable()
export class IdentityService {
  private readonly orgs = new Map<string, OrganizationRecord>();
  private readonly memberships = new Map<string, MembershipRecord[]>();

  registerOrganization(dto: RegisterOrganizationDto, creatorUserId: string): {
    organization: OrganizationRecord;
    membership: MembershipRecord;
  } {
    const orgId = crypto.randomUUID();
    const org: OrganizationRecord = {
      id: orgId,
      type: dto.type,
      legalName: dto.legalName,
      taxId: dto.taxId.toUpperCase(),
      countryCode: dto.countryCode.toUpperCase(),
      employeeBand: dto.employeeBand,
      kybStatus: dto.type === 'provider' ? 'pending' : 'verified',
      rcInsuranceVerified: false,
      createdAt: new Date().toISOString(),
    };
    this.orgs.set(orgId, org);

    const defaultRole: MemberRole =
      dto.ownerRole ??
      (dto.type === 'client'
        ? 'buyer_admin'
        : dto.type === 'provider'
          ? 'provider_owner'
          : 'landu_admin');

    const membership: MembershipRecord = {
      id: crypto.randomUUID(),
      userId: creatorUserId,
      organizationId: orgId,
      role: defaultRole,
    };
    this.memberships.set(orgId, [membership]);
    return { organization: org, membership };
  }

  assertTenantAccess(actor: AuthSessionUser, targetOrgId: string): void {
    const isInternal = actor.role === 'landu_admin' || actor.role === 'landu_mediator';
    if (!isInternal && actor.organizationId !== targetOrgId) {
      throw new ForbiddenException(
        `Multi-tenant RLS boundary violation: org ${actor.organizationId} cannot access org ${targetOrgId}`,
      );
    }
  }

  getOrganizationForActor(actor: AuthSessionUser, orgId: string): OrganizationRecord {
    this.assertTenantAccess(actor, orgId);
    const org = this.orgs.get(orgId);
    if (!org) {
      throw new NotFoundException(`Organization ${orgId} not found`);
    }
    return org;
  }

  getKybStatus(actor: AuthSessionUser, orgId: string) {
    const org = this.getOrganizationForActor(actor, orgId);
    return {
      organizationId: org.id,
      legalName: org.legalName,
      taxId: org.taxId,
      kybStatus: org.kybStatus,
      externalPspAccountId: org.externalPspAccountId ?? null,
      rcInsuranceVerified: org.rcInsuranceVerified,
      rcPolicyLimitEur: org.rcPolicyLimitEur ?? null,
    };
  }

  updateKybStatus(orgId: string, dto: UpdateKybStatusDto) {
    const org = this.orgs.get(orgId);
    if (!org) {
      throw new NotFoundException(`Organization ${orgId} not found`);
    }
    org.kybStatus = dto.kybStatus;
    if (dto.externalPspAccountId !== undefined) {
      org.externalPspAccountId = dto.externalPspAccountId;
    }
    if (dto.rcInsuranceVerified !== undefined) {
      org.rcInsuranceVerified = dto.rcInsuranceVerified;
    }
    if (dto.rcPolicyLimitEur !== undefined) {
      org.rcPolicyLimitEur = dto.rcPolicyLimitEur;
    }
    this.orgs.set(orgId, org);
    return {
      organizationId: org.id,
      kybStatus: org.kybStatus,
      externalPspAccountId: org.externalPspAccountId ?? null,
      rcInsuranceVerified: org.rcInsuranceVerified,
      rcPolicyLimitEur: org.rcPolicyLimitEur ?? null,
    };
  }
}
