import { z } from 'zod';

export const Top3CandidateCardSchema = z.object({
  rank: z.number().int().min(1).max(3),
  proposalId: z.string().uuid(),
  providerOrgId: z.string().uuid(),
  providerLabel: z.string(),
  badge: z.string(),
  fixedPriceEur: z.number(),
  monthlyRunCostEur: z.number(),
  deliveryWeeks: z.number().int(),
  warrantyWeeks: z.number().int(),
  impliedHourlyRateEur: z.number(),
  parityPenaltyPoints: z.number(),
  breakdown: z.object({
    technicalFit: z.number(),
    bayesianHistory: z.number(),
    netViability: z.number(),
    clarityAndRisk: z.number(),
    humanOverrideDelta: z.number(),
  }),
  totalScore100: z.number(),
  llmVerdict: z.string(),
  honestRiskToWatch: z.string(),
  evidenceQuotes: z.array(z.string()),
  llmEvalTraceId: z.string(),
});
export type Top3CandidateCard = z.infer<typeof Top3CandidateCardSchema>;

export const Top3ComparisonResponseSchema = z.object({
  challengeId: z.string().uuid(),
  publicCode: z.string(),
  hitlApproved: z.boolean(),
  totalProposalsEvaluated: z.number().int(),
  knockoutRejectedCount: z.number().int(),
  top3: z.array(Top3CandidateCardSchema).max(3),
});
export type Top3ComparisonResponse = z.infer<typeof Top3ComparisonResponseSchema>;

export const ScoringOverrideDtoSchema = z.object({
  proposalId: z.string().uuid(),
  humanOverrideDelta: z.number().min(-15).max(15),
  reason: z.string().min(10).max(600),
  publishTop3: z.boolean().default(false),
});
export type ScoringOverrideDto = z.infer<typeof ScoringOverrideDtoSchema>;

export const QuartileFeedbackSchema = z.object({
  proposalId: z.string().uuid(),
  providerOrgId: z.string().uuid(),
  challengePublicCode: z.string(),
  selectedInTop3: z.boolean(),
  priceQuartile: z.enum(['Q1_LOWEST', 'Q2_COMPETITIVE', 'Q3_ABOVE_MEDIAN', 'Q4_HIGHEST']),
  technicalQuartile: z.enum(['Q1_TOP', 'Q2_STRONG', 'Q3_AVERAGE', 'Q4_BELOW']),
  knockoutReasons: z.array(z.string()),
  parityWarning: z.string().nullable(),
  actionableFeedback: z.string(),
});
export type QuartileFeedback = z.infer<typeof QuartileFeedbackSchema>;
