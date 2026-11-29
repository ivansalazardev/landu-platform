import { z } from 'zod';

/**
 * Schema for a data-driven VerticalPack.
 * Allows Landu to launch new B2B verticals (e.g. Cybersecurity NIS2, BI/Data, ERP modules)
 * through versioned configuration instead of rewriting core application code.
 */
export const MilestoneBlueprintSchema = z.object({
  number: z.number().int().min(1).max(4),
  weightPct: z.number().int().min(5).max(60),
  title: z.string().min(3),
  acceptanceCriteria: z.string().min(10),
});

export const VerticalPackSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    version: z.number().int().positive(),
    displayName: z.string().min(3),
    targetCountry: z.string().length(2),
    ticketBandEur: z.object({
      min: z.number().positive(),
      max: z.number().positive(),
    }),
    knockoutRules: z.object({
      maxBudgetOverrunRatio: z.number().min(1).max(1.5),
      maxDurationOverrunRatio: z.number().min(1).max(2.0),
      minWarrantyWeeks: z.number().int().min(1),
      requireEscrowAcceptance: z.boolean(),
      requireNamedSeniorTeam: z.boolean(),
    }),
    rubricWeights: z.object({
      technicalFit: z.number().int().positive(),
      verifiedHistory: z.number().int().positive(),
      planAndBudgetViability: z.number().int().positive(),
      clarityAndRiskMitigation: z.number().int().positive(),
    }),
    parityPolicy: z.object({
      toleranceRatio: z.number().min(1).max(1.15),
      moderatePenaltyPoints: z.number().min(0).max(10),
      severeOverrunRatio: z.number().min(1.05).max(1.3),
      severePenaltyPoints: z.number().min(0).max(15),
    }),
    defaultMilestones: z.array(MilestoneBlueprintSchema).length(4),
  })
  .refine(
    (pack) =>
      pack.rubricWeights.technicalFit +
        pack.rubricWeights.verifiedHistory +
        pack.rubricWeights.planAndBudgetViability +
        pack.rubricWeights.clarityAndRiskMitigation ===
      100,
    { message: 'Rubric weights must sum to exactly 100 points' },
  )
  .refine(
    (pack) =>
      pack.defaultMilestones.reduce((acc, m) => acc + m.weightPct, 0) === 100,
    { message: 'Default milestone weights must sum to exactly 100%' },
  );

export type VerticalPack = z.infer<typeof VerticalPackSchema>;

/**
 * Strict structured output produced by the AI Brief Builder.
 */
export const StandardizedBriefSchema = z.object({
  publicCode: z.string().min(4),
  verticalId: z.string(),
  anonymizedCompanyProfile: z.string().min(5),
  painScore: z.number().int().min(0).max(20),
  budgetMaxEur: z.number().positive(),
  targetWeeks: z.number().int().positive(),
  erpSystem: z.string().min(2),
  apiConfirmed: z.boolean(),
  mustHaveScope: z.array(z.string()).min(1),
  explicitExclusions: z.array(z.string()).min(1),
  commitmentMode: z.enum(['agenda_lock', 'refundable_deposit_300']),
});

export type StandardizedBrief = z.infer<typeof StandardizedBriefSchema>;
