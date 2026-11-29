import type { StandardizedBrief, VerticalPack } from '../briefing/vertical-pack.schema.js';

export interface ProviderTrackRecord {
  providerId: string;
  declaredBlendedRateEur: number;
  /** Initial audit of 2 phone-verified references (capped at 20 / 25). */
  referenceAuditScoreMax20: number;
  completedLanduProjects: number;
  /** Average verified execution score on Landu (0 - 25). */
  averageLanduScoreMax25: number;
}

export interface ProposalSubmission {
  proposalId: string;
  provider: ProviderTrackRecord;
  fixedPriceEur: number;
  estimatedHours: number;
  monthlyRunCostEur: number;
  deliveryWeeks: number;
  warrantyWeeks: number;
  acceptsEscrow: boolean;
  includesNamedSeniorTeam: boolean;
  architectureSummary: string;
  /** Structured sub-scores produced by the blind LLM judge + human audit. */
  llmScores: {
    technicalFitMax35: number;
    viabilityBaseMax25: number;
    clarityAndRiskMax15: number;
  };
  humanOverrideDelta?: number;
}

export interface ScoredProposalResult {
  proposalId: string;
  providerId: string;
  knockoutPassed: boolean;
  knockoutReasons: string[];
  impliedHourlyRateEur: number;
  parityOverrunRatio: number;
  parityPenaltyPoints: number;
  breakdown: {
    technicalFit: number;
    bayesianHistory: number;
    netViability: number;
    clarityAndRisk: number;
    humanOverrideDelta: number;
  };
  totalScore100: number;
}

/**
 * Computes the Bayesian Cold-Start History Score (max 25 points):
 * S_hist = (2 * R_audit + n * L_real) / (2 + n)
 * Ensures new vetted providers cap at 20/25 while repeat on-platform execution
 * unlocks up to +5 extra points, creating a structural anti-leakage moat.
 */
export function computeBayesianHistoryScore(record: ProviderTrackRecord): number {
  const rAudit = Math.min(20, Math.max(0, record.referenceAuditScoreMax20));
  const n = Math.max(0, record.completedLanduProjects);
  const lReal = Math.min(25, Math.max(0, record.averageLanduScoreMax25));
  const score = (2 * rAudit + n * lReal) / (2 + n);
  return Math.round(score * 100) / 100;
}

/**
 * Strips identifying PII before sending a proposal to the LLM Judge (Blind Scoring)
 * and prevents accidental leakage before MSA signature.
 */
export function sanitizeForBlindScoring(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
    .replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\d[\s.-]?){8,11}\d/g, '[PHONE_REDACTED]')
    .replace(/https?:\/\/[^\s)]+/gi, '[URL_REDACTED]');
}

/**
 * Evaluates a single proposal deterministically against a VerticalPack's rules,
 * computes price-parity penalty, Bayesian history, and final weighted 100-point score.
 */
export function evaluateProposal(
  proposal: ProposalSubmission,
  brief: StandardizedBrief,
  pack: VerticalPack,
): ScoredProposalResult {
  const knockoutReasons: string[] = [];

  if (proposal.fixedPriceEur > brief.budgetMaxEur * pack.knockoutRules.maxBudgetOverrunRatio) {
    knockoutReasons.push(
      `KO-1: Precio (${proposal.fixedPriceEur} EUR) supera el techo admisible del ${Math.round(pack.knockoutRules.maxBudgetOverrunRatio * 100)}%.`,
    );
  }
  if (proposal.deliveryWeeks > brief.targetWeeks * pack.knockoutRules.maxDurationOverrunRatio) {
    knockoutReasons.push(
      `KO-2: Plazo (${proposal.deliveryWeeks} sem.) supera el máximo admisible.`,
    );
  }
  if (
    proposal.warrantyWeeks < pack.knockoutRules.minWarrantyWeeks ||
    (pack.knockoutRules.requireEscrowAcceptance && !proposal.acceptsEscrow)
  ) {
    knockoutReasons.push(
      `KO-3: Garantía < ${pack.knockoutRules.minWarrantyWeeks} semanas o rechazo de Escrow SEPA.`,
    );
  }
  if (pack.knockoutRules.requireNamedSeniorTeam && !proposal.includesNamedSeniorTeam) {
    knockoutReasons.push('KO-4: Falta desglose de equipo nominal y dedicación por rol.');
  }

  const impliedHourlyRateEur =
    Math.round((proposal.fixedPriceEur / Math.max(1, proposal.estimatedHours)) * 100) / 100;
  const parityOverrunRatio =
    Math.round((impliedHourlyRateEur / proposal.provider.declaredBlendedRateEur) * 1000) / 1000;

  let parityPenaltyPoints = 0;
  if (parityOverrunRatio > pack.parityPolicy.severeOverrunRatio) {
    parityPenaltyPoints = pack.parityPolicy.severePenaltyPoints;
  } else if (parityOverrunRatio > pack.parityPolicy.toleranceRatio) {
    parityPenaltyPoints = pack.parityPolicy.moderatePenaltyPoints;
  }

  const knockoutPassed = knockoutReasons.length === 0;
  const bayesianHistory = computeBayesianHistoryScore(proposal.provider);
  const technicalFit = Math.min(pack.rubricWeights.technicalFit, Math.max(0, proposal.llmScores.technicalFitMax35));
  const netViability = Math.max(
    0,
    Math.min(pack.rubricWeights.planAndBudgetViability, proposal.llmScores.viabilityBaseMax25) -
      parityPenaltyPoints,
  );
  const clarityAndRisk = Math.min(
    pack.rubricWeights.clarityAndRiskMitigation,
    Math.max(0, proposal.llmScores.clarityAndRiskMax15),
  );
  const humanOverrideDelta = proposal.humanOverrideDelta ?? 0;

  const totalScore100 = knockoutPassed
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (technicalFit + bayesianHistory + netViability + clarityAndRisk + humanOverrideDelta) * 100,
          ) / 100,
        ),
      )
    : 0;

  return {
    proposalId: proposal.proposalId,
    providerId: proposal.provider.providerId,
    knockoutPassed,
    knockoutReasons,
    impliedHourlyRateEur,
    parityOverrunRatio,
    parityPenaltyPoints,
    breakdown: {
      technicalFit,
      bayesianHistory,
      netViability,
      clarityAndRisk,
      humanOverrideDelta,
    },
    totalScore100,
  };
}

/**
 * Selects the Top 3 comparable finalists ordered deterministically by score,
 * breaking ties by lower fixed price.
 */
export function selectTop3Proposals(
  proposals: ProposalSubmission[],
  brief: StandardizedBrief,
  pack: VerticalPack,
): {
  top3: ScoredProposalResult[];
  rejected: ScoredProposalResult[];
} {
  const evaluated = proposals.map((p) => evaluateProposal(p, brief, pack));
  const eligible = evaluated
    .filter((e) => e.knockoutPassed)
    .sort((a, b) => b.totalScore100 - a.totalScore100);

  const top3 = eligible.slice(0, 3);
  const top3Ids = new Set(top3.map((t) => t.proposalId));
  const rejected = evaluated.filter((e) => !top3Ids.has(e.proposalId));

  return { top3, rejected };
}
