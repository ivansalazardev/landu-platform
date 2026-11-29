import { z } from 'zod';

export const MilestoneStateSchema = z.enum([
  'PENDING_FUNDING',
  'ESCROW_FUNDED',
  'IN_PROGRESS',
  'DELIVERED_REVIEW',
  'APPROVED',
  'AUTO_APPROVED_5D',
  'DISPUTE_72H',
  'PUNCH_LIST',
  'PARTIAL_REFUND',
  'SETTLED_90_10',
]);
export type MilestoneStateDto = z.infer<typeof MilestoneStateSchema>;

export const MilestoneActionDtoSchema = z.object({
  milestoneId: z.string().uuid(),
  action: z.enum([
    'MARK_IN_PROGRESS',
    'DELIVER_EVIDENCE',
    'APPROVE',
    'OPEN_DISPUTE_72H',
    'ISSUE_PUNCH_LIST',
    'RESOLVE_PARTIAL_REFUND',
  ]),
  evidenceUrl: z.string().url().optional(),
  notes: z.string().min(5).max(1500).optional(),
  clientRefundCents: z.number().int().min(0).optional(),
});
export type MilestoneActionDto = z.infer<typeof MilestoneActionDtoSchema>;

export const EscrowWebhookEventSchema = z.object({
  eventId: z.string().min(4),
  provider: z.enum(['stripe_connect', 'mangopay']),
  type: z.enum(['deposit_300_funded', 'milestone_sepa_funded', 'milestone_payout_settled']),
  idempotencyKey: z.string().min(4),
  challengeId: z.string().uuid().optional(),
  milestoneId: z.string().uuid().optional(),
  clientOrgId: z.string().uuid(),
  providerOrgId: z.string().uuid().optional(),
  amountCents: z.number().int().positive(),
  applyRefundableDepositCents: z.number().int().min(0).default(0),
  externalPspRef: z.string().min(3),
});
export type EscrowWebhookEvent = z.infer<typeof EscrowWebhookEventSchema>;

export const SignSowContractDtoSchema = z.object({
  challengeId: z.string().uuid(),
  winningProposalId: z.string().uuid(),
  signerRole: z.enum(['client', 'provider']),
  signerEmail: z.string().email(),
});
export type SignSowContractDto = z.infer<typeof SignSowContractDtoSchema>;

export const LogLanduHoursDtoSchema = z.object({
  challengeId: z.string().uuid(),
  hoursDelta: z.number().positive().max(24),
  phase: z.enum(['briefing', 'matching_qa', 'top3_hitl', 'sow_kickoff', 'milestone_ops', 'mediation']),
  note: z.string().min(3).max(300),
});
export type LogLanduHoursDto = z.infer<typeof LogLanduHoursDtoSchema>;

export const BenchmarkQueryDtoSchema = z.object({
  erpSystem: z.string().min(2).default('SAP Business One'),
  processType: z.enum([
    'ocr_document_automation',
    'erp_api_integration',
    'ai_copilot_quoting',
    'ops_data_pipeline',
  ]),
  apiConfirmed: z.boolean().default(true),
  targetWeeks: z.number().int().min(4).max(20).default(8),
});
export type BenchmarkQueryDto = z.infer<typeof BenchmarkQueryDtoSchema>;
