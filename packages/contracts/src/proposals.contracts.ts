import { z } from 'zod';

export const TeamRoleAllocationSchema = z.object({
  role: z.string().min(2).max(80),
  namedProfile: z.string().min(2).max(100),
  yearsExperience: z.number().int().min(1).max(35),
  dedicationPct: z.number().int().min(10).max(100),
  hours: z.number().int().min(4).max(2000),
});

export const MilestonePlanItemSchema = z.object({
  number: z.number().int().min(1).max(4),
  weightPct: z.number().int().min(5).max(60),
  deliveryWeek: z.number().int().min(1).max(40),
  binaryDeliverable: z.string().min(10).max(400),
});

export const SubmitProposalDtoSchema = z
  .object({
    challengeId: z.string().uuid(),
    /** Block 1: Specific architectural approach (max 350 words) */
    architectureApproach: z.string().min(40).max(2500),
    /** Block 2: 4 milestones confirmation & exact weeks */
    milestonesPlan: z.array(MilestonePlanItemSchema).length(4),
    /** Block 3: Closed fixed price + total estimated hours */
    fixedPriceEur: z.number().positive().max(1_000_000),
    estimatedHours: z.number().int().min(20).max(5000),
    /** Block 4: Transparent post-delivery monthly run cost */
    monthlyRunCostEur: z.number().min(0).max(50_000),
    /** Block 5: Named senior team & role hours */
    teamAllocations: z.array(TeamRoleAllocationSchema).min(1),
    /** Block 6: 2 verified analogous case studies */
    verifiedCaseStudies: z.array(z.string().min(10).max(400)).min(2).max(4),
    /** Block 7: Risks, client week-1 dependencies & Plan B */
    riskMatrixAndPlanB: z.string().min(25).max(1500),
    /** Block 8: Corrective warranty weeks (>=4) & Escrow acceptance */
    deliveryWeeks: z.number().int().min(2).max(40),
    warrantyWeeks: z.number().int().min(0).max(52),
    acceptsEscrow: z.boolean(),
    /** Block 9: Real kick-off availability */
    kickoffAvailableInDays: z.number().int().min(1).max(60),
  })
  .refine(
    (data) => data.milestonesPlan.reduce((sum, item) => sum + item.weightPct, 0) === 100,
    { message: 'La suma de porcentajes de los 4 hitos debe ser exactamente 100%.' },
  );
export type SubmitProposalDto = z.infer<typeof SubmitProposalDtoSchema>;

export const InviteProvidersDtoSchema = z.object({
  challengeId: z.string().uuid(),
  providerOrgIds: z.array(z.string().uuid()).min(1).max(8),
  windowBusinessDays: z.number().int().min(3).max(10).default(5),
});
export type InviteProvidersDto = z.infer<typeof InviteProvidersDtoSchema>;

export const QaQuestionDtoSchema = z.object({
  challengeId: z.string().uuid(),
  questionText: z.string().min(10).max(1200),
});
export type QaQuestionDto = z.infer<typeof QaQuestionDtoSchema>;

export const QaAnswerDtoSchema = z.object({
  answerText: z.string().min(5).max(2000),
});
export type QaAnswerDto = z.infer<typeof QaAnswerDtoSchema>;
