import { z } from 'zod';
import { StandardizedBriefSchema } from '@landu/core';

export const CommitmentModeSchema = z.enum(['agenda_lock', 'refundable_deposit_300']);
export type CommitmentMode = z.infer<typeof CommitmentModeSchema>;

export const BriefInterviewInputSchema = z.object({
  verticalId: z.string().default('automation-ai-es'),
  /** Block A — Business Pain & Success KPI */
  companySectorProfile: z.string().min(5).max(200),
  companyRealName: z.string().min(2).max(160).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().min(6).max(30).optional(),
  manualProcessPain: z.string().min(15).max(1500),
  quantifiedCostText: z.string().min(10).max(1000),
  successKpiText: z.string().min(10).max(1000),
  /** Block B — Technical Environment & Integrations */
  erpSystem: z.string().min(2).max(120),
  infraMode: z.enum(['cloud_api', 'onprem_api', 'onprem_unknown']),
  apiConfirmed: z.boolean(),
  dataFormats: z.string().min(3).max(400),
  /** Block C — Security, Users & Internal Owner */
  usersSummary: z.string().min(3).max(300),
  securityRequirements: z.string().min(5).max(500),
  internalOwnerCommitment: z.string().min(5).max(300),
  /** Block D — Budget, Deadline & Anti-Window-Shopping Commitment */
  targetWeeks: z.number().int().min(3).max(26),
  budgetMinEur: z.number().int().min(5_000).max(500_000),
  budgetMaxEur: z.number().int().min(10_000).max(1_000_000),
  deciderInvolvement: z.enum(['yes_ceo_coo', 'committee', 'exploring']),
  commitmentMode: CommitmentModeSchema,
});
export type BriefInterviewInput = z.infer<typeof BriefInterviewInputSchema>;

export const GenerateBriefResponseSchema = z.object({
  challengeId: z.string().uuid(),
  publicCode: z.string(),
  status: z.enum([
    'draft',
    'qualified_published',
    'evaluating_top3',
    'top3_delivered',
    'closed_won',
    'closed_lost',
    'ghosted',
  ]),
  painScore: z.number().int().min(0).max(20),
  qualified: z.boolean(),
  requiresHito1AssumptionClause: z.boolean(),
  hito1AssumptionClause: z.string().nullable(),
  benchmarkEur: z.object({
    low: z.number(),
    mid: z.number(),
    high: z.number(),
  }),
  brief: StandardizedBriefSchema,
  anonymizedMarkdown: z.string().min(50),
  milestonesBlueprint: z
    .array(
      z.object({
        number: z.number().int().min(1).max(4),
        weightPct: z.number().int(),
        title: z.string(),
        acceptanceCriteria: z.string(),
        estimatedEur: z.number(),
      }),
    )
    .length(4),
});
export type GenerateBriefResponse = z.infer<typeof GenerateBriefResponseSchema>;
