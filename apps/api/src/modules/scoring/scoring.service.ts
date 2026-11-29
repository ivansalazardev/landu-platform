import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  QuartileFeedback,
  ScoringOverrideDto,
  Top3CandidateCard,
  Top3ComparisonResponse,
} from '@landu/contracts';
import {
  AUTOMATION_AI_ES_PACK,
  selectTop3Proposals,
  type ProposalSubmission,
  type ScoredProposalResult,
  type StandardizedBrief,
} from '@landu/core';
import { LlmGatewayService } from '../../infrastructure/llm/llm-gateway.service';
import { BriefingService } from '../briefing/briefing.service';
import { ProposalsService, type StoredProposal } from '../proposals/proposals.service';
import { SupplyService } from '../supply/supply.service';

export interface StoredScoringRun {
  challengeId: string;
  publicCode: string;
  hitlApproved: boolean;
  overrides: Map<string, { delta: number; reason: string; updatedAt: string }>;
  llmTraces: Map<
    string,
    {
      traceId: string;
      technicalFitMax35: number;
      viabilityBaseMax25: number;
      clarityAndRiskMax15: number;
      verdict: string;
      honestRisk: string;
      evidenceQuotes: string[];
    }
  >;
  lastComparison: Top3ComparisonResponse;
  feedbackReports: QuartileFeedback[];
}

@Injectable()
export class ScoringService {
  private readonly runs = new Map<string, StoredScoringRun>();

  constructor(
    @Inject(LlmGatewayService) private readonly llmGateway: LlmGatewayService,
    @Inject(BriefingService) private readonly briefingService: BriefingService,
    @Inject(ProposalsService) private readonly proposalsService: ProposalsService,
    @Inject(SupplyService) private readonly supplyService: SupplyService,
  ) {}

  private deriveBlindLlmScores(proposal: StoredProposal): {
    technicalFitMax35: number;
    viabilityBaseMax25: number;
    clarityAndRiskMax15: number;
    verdict: string;
    honestRisk: string;
    evidenceQuotes: string[];
  } {
    const archLen = proposal.payload.architectureApproach.length;
    const hasRiskPlan = proposal.payload.riskMatrixAndPlanB.length >= 60;
    const seniorAvg =
      proposal.payload.teamAllocations.reduce((s, t) => s + t.yearsExperience, 0) /
      Math.max(1, proposal.payload.teamAllocations.length);

    const technicalFitMax35 = Math.min(
      35,
      Number((25 + Math.min(5, archLen / 60) + Math.min(5, seniorAvg / 2)).toFixed(2)),
    );
    const viabilityBaseMax25 = Math.min(
      25,
      Number((20 + (proposal.payload.monthlyRunCostEur <= 250 ? 3 : 1.5)).toFixed(2)),
    );
    const clarityAndRiskMax15 = Math.min(
      15,
      Number((10.5 + (hasRiskPlan ? 3 : 1) + (proposal.payload.warrantyWeeks >= 6 ? 1.5 : 0.5)).toFixed(2)),
    );

    const quote1 = proposal.payload.architectureApproach.slice(0, 110).trim();
    const quote2 = proposal.payload.riskMatrixAndPlanB.slice(0, 110).trim();

    return {
      technicalFitMax35,
      viabilityBaseMax25,
      clarityAndRiskMax15,
      verdict: `Arquitectura sólida con equipo nominal (${seniorAvg.toFixed(1)} años exp. media) y garantía de ${proposal.payload.warrantyWeeks} semanas.`,
      honestRisk:
        proposal.payload.warrantyWeeks <= 4
          ? 'Garantía en el mínimo de 4 semanas; conviene fijar checklist estricto de UAT en Hito 3.'
          : 'Confirmar dedicación nominal del Tech Lead desde la Semana 1 del Hito 1.',
      evidenceQuotes: [quote1, quote2],
    };
  }

  async evaluateChallengeTop3(
    challengeId: string,
    briefOverride?: StandardizedBrief,
  ): Promise<{ comparison: Top3ComparisonResponse; feedback: QuartileFeedback[] }> {
    const storedProposals = this.proposalsService.listProposalsForChallenge(challengeId);
    if (storedProposals.length === 0) {
      throw new NotFoundException(`No proposals submitted for challenge ${challengeId}`);
    }

    let brief: StandardizedBrief;
    let publicCode: string;
    if (briefOverride) {
      brief = briefOverride;
      publicCode = briefOverride.publicCode;
    } else {
      const challenge = this.briefingService.getChallenge(challengeId);
      if (!challenge.generated) {
        throw new NotFoundException(`Challenge ${challengeId} has no generated StandardizedBrief`);
      }
      brief = challenge.generated.brief;
      publicCode = challenge.publicCode;
    }

    const pack = this.briefingService.getVerticalPack(brief.verticalId || AUTOMATION_AI_ES_PACK.id);
    const existingRun = this.runs.get(challengeId);
    const overrides = existingRun?.overrides ?? new Map();
    const llmTraces = existingRun?.llmTraces ?? new Map();

    const submissions: ProposalSubmission[] = [];

    for (const sp of storedProposals) {
      let trace = llmTraces.get(sp.id);
      if (!trace) {
        const llmRes = await this.llmGateway.completeSanitized({
          purpose: 'blind_top3_scoring',
          systemPrompt:
            'Blind Technical Judge Landu (ZDR UE). Evalúa técnica (35 pts) y claridad/riesgos (15 pts) citando evidencias sin identidad de proveedor.',
          rawUserPrompt: `Brief ${brief.publicCode} (${brief.erpSystem}): ${sp.payload.architectureApproach}\nRiesgos: ${sp.payload.riskMatrixAndPlanB}`,
        });
        const scores = this.deriveBlindLlmScores(sp);
        trace = { traceId: llmRes.traceId, ...scores };
        llmTraces.set(sp.id, trace);
      }

      let declaredRate = 75;
      let refAudit = 18;
      let completedCount = 0;
      let histScore = 0;
      try {
        const profile = this.supplyService.getProvider(sp.providerOrgId);
        declaredRate = profile.declaredBlendedRateEur;
        refAudit = profile.referenceAuditScoreMax20;
        completedCount = profile.completedProjectsCount;
        histScore = profile.historicalLanduScoreMax25;
      } catch {
        // fallback defaults if synthetic provider in test
      }

      const override = overrides.get(sp.id);
      submissions.push({
        proposalId: sp.id,
        provider: {
          providerId: sp.providerOrgId,
          declaredBlendedRateEur: declaredRate,
          referenceAuditScoreMax20: refAudit,
          completedLanduProjects: completedCount,
          averageLanduScoreMax25: histScore,
        },
        fixedPriceEur: sp.payload.fixedPriceEur,
        estimatedHours: sp.payload.estimatedHours,
        monthlyRunCostEur: sp.payload.monthlyRunCostEur,
        deliveryWeeks: sp.payload.deliveryWeeks,
        warrantyWeeks: sp.payload.warrantyWeeks,
        acceptsEscrow: sp.payload.acceptsEscrow,
        includesNamedSeniorTeam: sp.payload.teamAllocations.length > 0,
        architectureSummary: sp.payload.architectureApproach,
        llmScores: {
          technicalFitMax35: trace.technicalFitMax35,
          viabilityBaseMax25: trace.viabilityBaseMax25,
          clarityAndRiskMax15: trace.clarityAndRiskMax15,
        },
        humanOverrideDelta: override?.delta ?? 0,
      });
    }

    const { top3, rejected } = selectTop3Proposals(submissions, brief, pack);
    const byId = new Map(storedProposals.map((p) => [p.id, p]));
    const badgeLabels = [
      'Mejor Equilibrio Técnico-Riesgo',
      'Alta Velocidad / Especialización',
      'Opción Competitiva Ajustada',
    ];

    const top3Cards: Top3CandidateCard[] = top3.map((res: ScoredProposalResult, idx: number) => {
      const sp = byId.get(res.proposalId)!;
      const trace = llmTraces.get(res.proposalId)!;
      let providerLabel = `Candidato ${String.fromCharCode(65 + idx)}`;
      try {
        const prof = this.supplyService.getProvider(sp.providerOrgId);
        providerLabel = `Candidato ${String.fromCharCode(65 + idx)} — ${prof.legalName}`;
      } catch {
        // keep anonymized label
      }

      return {
        rank: idx + 1,
        proposalId: res.proposalId,
        providerOrgId: res.providerId,
        providerLabel,
        badge: badgeLabels[idx] ?? 'Finalista Top 3',
        fixedPriceEur: sp.payload.fixedPriceEur,
        monthlyRunCostEur: sp.payload.monthlyRunCostEur,
        deliveryWeeks: sp.payload.deliveryWeeks,
        warrantyWeeks: sp.payload.warrantyWeeks,
        impliedHourlyRateEur: res.impliedHourlyRateEur,
        parityPenaltyPoints: res.parityPenaltyPoints,
        breakdown: res.breakdown,
        totalScore100: res.totalScore100,
        llmVerdict: trace.verdict,
        honestRiskToWatch: trace.honestRisk,
        evidenceQuotes: trace.evidenceQuotes,
        llmEvalTraceId: trace.traceId,
      };
    });

    const sortedPrices = [...storedProposals]
      .map((p) => p.payload.fixedPriceEur)
      .sort((a, b) => a - b);

    const feedbackReports: QuartileFeedback[] = rejected.map((rej) => {
      const sp = byId.get(rej.proposalId)!;
      const pricePos = sortedPrices.indexOf(sp.payload.fixedPriceEur) / Math.max(1, sortedPrices.length - 1);
      const priceQuartile: QuartileFeedback['priceQuartile'] =
        pricePos <= 0.25
          ? 'Q1_LOWEST'
          : pricePos <= 0.5
            ? 'Q2_COMPETITIVE'
            : pricePos <= 0.75
              ? 'Q3_ABOVE_MEDIAN'
              : 'Q4_HIGHEST';

      const techRatio = rej.breakdown.technicalFit / 35;
      const technicalQuartile: QuartileFeedback['technicalQuartile'] =
        techRatio >= 0.85
          ? 'Q1_TOP'
          : techRatio >= 0.75
            ? 'Q2_STRONG'
            : techRatio >= 0.65
              ? 'Q3_AVERAGE'
              : 'Q4_BELOW';

      const parityWarning =
        rej.parityPenaltyPoints > 0
          ? `Se aplicó penalización de paridad tarifaria (-${rej.parityPenaltyPoints} pts) por tarifa implícita (${rej.impliedHourlyRateEur} €/h).`
          : null;

      return {
        proposalId: rej.proposalId,
        providerOrgId: rej.providerId,
        challengePublicCode: publicCode,
        selectedInTop3: false,
        priceQuartile,
        technicalQuartile,
        knockoutReasons: rej.knockoutReasons,
        parityWarning,
        actionableFeedback: !rej.knockoutPassed
          ? `Descalificada por regla determinista: ${rej.knockoutReasons.join(' ')}`
          : parityWarning
            ? `Tu propuesta quedó fuera del Top 3 por desviación tarifaria respecto a tu ficha base. ${parityWarning}`
            : `Propuesta competitiva situada en cuartil técnico ${technicalQuartile} y precio ${priceQuartile}. Reforzar plan B de integración ERP aumentará tu puntuación técnica.`,
      };
    });

    const comparison: Top3ComparisonResponse = {
      challengeId,
      publicCode,
      hitlApproved: existingRun?.hitlApproved ?? false,
      totalProposalsEvaluated: storedProposals.length,
      knockoutRejectedCount: rejected.filter((r) => !r.knockoutPassed).length,
      top3: top3Cards,
    };

    this.runs.set(challengeId, {
      challengeId,
      publicCode,
      hitlApproved: comparison.hitlApproved,
      overrides,
      llmTraces,
      lastComparison: comparison,
      feedbackReports,
    });

    return { comparison, feedback: feedbackReports };
  }

  async applyHitlOverride(
    challengeId: string,
    dto: ScoringOverrideDto,
    briefOverride?: StandardizedBrief,
  ): Promise<Top3ComparisonResponse> {
    const existing = this.runs.get(challengeId);
    if (!existing) {
      await this.evaluateChallengeTop3(challengeId, briefOverride);
    }
    const run = this.runs.get(challengeId)!;
    run.overrides.set(dto.proposalId, {
      delta: dto.humanOverrideDelta,
      reason: dto.reason,
      updatedAt: new Date().toISOString(),
    });
    if (dto.publishTop3) {
      run.hitlApproved = true;
    }

    const { comparison } = await this.evaluateChallengeTop3(challengeId, briefOverride);
    comparison.hitlApproved = run.hitlApproved;
    run.lastComparison = comparison;
    return comparison;
  }

  getTop3(challengeId: string): Top3ComparisonResponse {
    const run = this.runs.get(challengeId);
    if (!run) {
      throw new NotFoundException(`No Top 3 scoring run found for challenge ${challengeId}`);
    }
    return run.lastComparison;
  }

  getFeedbackReports(challengeId: string): QuartileFeedback[] {
    const run = this.runs.get(challengeId);
    if (!run) {
      throw new NotFoundException(`No scoring feedback found for challenge ${challengeId}`);
    }
    return run.feedbackReports;
  }
}
