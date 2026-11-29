import crypto from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  KybStatus,
  MatchedProvider,
  ProviderOnboardingDto,
  SupplyMatchRequestDto,
} from '@landu/contracts';
import { computeDeterministicEmbedding, cosineSimilarity } from './embedding.util';

export interface StoredProviderProfile {
  organizationId: string;
  legalName: string;
  taxId: string;
  city: string;
  contactEmail: string;
  teamSize: number;
  seniorRatio: number;
  declaredBlendedRateEur: number;
  rcInsuranceVerified: boolean;
  rcPolicyLimitEur: number;
  kybEscrowStatus: KybStatus;
  referenceAuditScoreMax20: number;
  completedProjectsCount: number;
  historicalLanduScoreMax25: number;
  consecutiveLosses: number;
  quarterlyCapacitySlots: number;
  verticalIds: string[];
  erpConnectors: string[];
  capabilitiesSummary: string;
  embedding: number[];
}

@Injectable()
export class SupplyService {
  private readonly providers = new Map<string, StoredProviderProfile>();

  constructor() {
    this.seedInitialFoundingPartners();
  }

  private seedInitialFoundingPartners(): void {
    const seeds: Array<Omit<StoredProviderProfile, 'embedding'>> = [
      {
        organizationId: '10000000-0000-4000-8000-000000000001',
        legalName: 'Kinetix Ops Lab S.L.',
        taxId: 'B81000001',
        city: 'Madrid',
        contactEmail: 'founders@kinetix-ops.es',
        teamSize: 14,
        seniorRatio: 0.72,
        declaredBlendedRateEur: 73,
        rcInsuranceVerified: true,
        rcPolicyLimitEur: 500_000,
        kybEscrowStatus: 'verified',
        referenceAuditScoreMax20: 19,
        completedProjectsCount: 3,
        historicalLanduScoreMax25: 24.5,
        consecutiveLosses: 0,
        quarterlyCapacitySlots: 3,
        verticalIds: ['automation-ai-es'],
        erpConnectors: ['SAP Business One', 'Odoo', 'Microsoft Dynamics 365 Business Central'],
        capabilitiesSummary:
          'Extracción OCR LLM pedidos PDF albaranes Python Azure EU integración SAP Business One distribución industrial',
      },
      {
        organizationId: '10000000-0000-4000-8000-000000000002',
        legalName: 'Nexo Industrial AI S.L.',
        taxId: 'B81000002',
        city: 'Bilbao',
        contactEmail: 'hola@nexoindustrial.ai',
        teamSize: 19,
        seniorRatio: 0.65,
        declaredBlendedRateEur: 78,
        rcInsuranceVerified: true,
        rcPolicyLimitEur: 600_000,
        kybEscrowStatus: 'verified',
        referenceAuditScoreMax20: 18.5,
        completedProjectsCount: 2,
        historicalLanduScoreMax25: 23.0,
        consecutiveLosses: 1,
        quarterlyCapacitySlots: 2,
        verticalIds: ['automation-ai-es'],
        erpConnectors: ['Microsoft Dynamics 365 Business Central', 'SAP Business One', 'Sage 200'],
        capabilitiesSummary:
          'Automatización industrial calidad planta trazabilidad albaranes agentes IA Microsoft Business Central SAP',
      },
      {
        organizationId: '10000000-0000-4000-8000-000000000003',
        legalName: 'Vértice Datos B2B S.L.',
        taxId: 'B81000003',
        city: 'Valencia',
        contactEmail: 'team@verticedatos.es',
        teamSize: 9,
        seniorRatio: 0.58,
        declaredBlendedRateEur: 64,
        rcInsuranceVerified: true,
        rcPolicyLimitEur: 350_000,
        kybEscrowStatus: 'verified',
        referenceAuditScoreMax20: 18.0,
        completedProjectsCount: 1,
        historicalLanduScoreMax25: 21.0,
        consecutiveLosses: 4, // Anti-burnout alert active
        quarterlyCapacitySlots: 2,
        verticalIds: ['automation-ai-es'],
        erpConnectors: ['Odoo', 'Holded', 'SAP Business One'],
        capabilitiesSummary:
          'Automatización ligera n8n FastAPI extracción pedidos PDF Odoo presupuesto técnico IA PYMEs',
      },
    ];

    for (const s of seeds) {
      this.providers.set(s.organizationId, {
        ...s,
        embedding: computeDeterministicEmbedding(
          `${s.capabilitiesSummary} ${s.erpConnectors.join(' ')}`,
        ),
      });
    }
  }

  applyFoundingPartner(dto: ProviderOnboardingDto): StoredProviderProfile {
    const organizationId = crypto.randomUUID();
    const record: StoredProviderProfile = {
      organizationId,
      legalName: dto.legalName,
      taxId: dto.taxId.toUpperCase(),
      city: dto.city,
      contactEmail: dto.contactEmail,
      teamSize: dto.teamSize,
      seniorRatio: dto.seniorRatio,
      declaredBlendedRateEur: dto.declaredBlendedRateEur,
      rcInsuranceVerified: dto.rcInsuranceVerified,
      rcPolicyLimitEur: dto.rcPolicyLimitEur,
      kybEscrowStatus: 'pending',
      referenceAuditScoreMax20: 0,
      completedProjectsCount: 0,
      historicalLanduScoreMax25: 0,
      consecutiveLosses: 0,
      quarterlyCapacitySlots: dto.quarterlyCapacitySlots,
      verticalIds: dto.verticalIds,
      erpConnectors: dto.erpConnectors,
      capabilitiesSummary: dto.capabilitiesSummary,
      embedding: computeDeterministicEmbedding(
        `${dto.capabilitiesSummary} ${dto.erpConnectors.join(' ')}`,
      ),
    };
    this.providers.set(organizationId, record);
    return record;
  }

  auditProvider(
    organizationId: string,
    patch: {
      kybEscrowStatus?: KybStatus;
      rcInsuranceVerified?: boolean;
      rcPolicyLimitEur?: number;
      referenceAuditScoreMax20?: number;
      quarterlyCapacitySlots?: number;
      consecutiveLosses?: number;
    },
  ): StoredProviderProfile {
    const provider = this.providers.get(organizationId);
    if (!provider) {
      throw new NotFoundException(`Provider ${organizationId} not found`);
    }
    Object.assign(provider, patch);
    this.providers.set(organizationId, provider);
    return provider;
  }

  listProviders(): StoredProviderProfile[] {
    return Array.from(this.providers.values());
  }

  getProvider(organizationId: string): StoredProviderProfile {
    const provider = this.providers.get(organizationId);
    if (!provider) {
      throw new NotFoundException(`Provider ${organizationId} not found`);
    }
    return provider;
  }

  /**
   * Matches 6-8 vetted boutiques using pgvector cosine similarity + ERP connector boost,
   * strictly excluding boutiques without capacity, unverified KYB, or RC < 300k EUR,
   * and boosting providers flagged for anti-burnout (consecutive_losses >= 4).
   */
  matchProviders(dto: SupplyMatchRequestDto): {
    eligibleCount: number;
    excludedCount: number;
    candidates: MatchedProvider[];
  } {
    const queryEmbedding = computeDeterministicEmbedding(`${dto.erpSystem} ${dto.briefSummary}`);
    const normalizedErp = dto.erpSystem.toLowerCase();

    const all = Array.from(this.providers.values());
    const eligible = all.filter(
      (p) =>
        p.kybEscrowStatus === 'verified' &&
        p.rcInsuranceVerified &&
        p.rcPolicyLimitEur >= 300_000 &&
        p.quarterlyCapacitySlots > 0 &&
        p.verticalIds.includes(dto.verticalId),
    );

    const ranked: MatchedProvider[] = eligible
      .map((p) => {
        const similarityScore = Number(cosineSimilarity(queryEmbedding, p.embedding).toFixed(4));
        const erpConnectorMatch = p.erpConnectors.some(
          (conn) =>
            conn.toLowerCase().includes(normalizedErp) ||
            normalizedErp.includes(conn.toLowerCase()),
        );
        const antiBurnoutBoostApplied = p.consecutiveLosses >= 4;
        const combinedMatchScore = Math.min(
          100,
          Number(
            (
              similarityScore * 60 +
              (erpConnectorMatch ? 28 : 0) +
              (antiBurnoutBoostApplied ? 12 : 0)
            ).toFixed(2),
          ),
        );

        return {
          organizationId: p.organizationId,
          legalName: p.legalName,
          city: p.city,
          teamSize: p.teamSize,
          seniorRatio: p.seniorRatio,
          declaredBlendedRateEur: p.declaredBlendedRateEur,
          quarterlyCapacitySlots: p.quarterlyCapacitySlots,
          consecutiveLosses: p.consecutiveLosses,
          antiBurnoutBoostApplied,
          similarityScore,
          erpConnectorMatch,
          combinedMatchScore,
        };
      })
      .sort((a, b) => b.combinedMatchScore - a.combinedMatchScore)
      .slice(0, dto.maxCandidates);

    return {
      eligibleCount: eligible.length,
      excludedCount: all.length - eligible.length,
      candidates: ranked,
    };
  }
}
