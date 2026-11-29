import {
  bigint,
  boolean,
  char,
  customType,
  date,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const vector1536 = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value: number[]): string {
    return `[${value.join(',')}]`;
  },
  fromDriver(value: string): number[] {
    return value
      .replace(/^\[|\]$/g, '')
      .split(',')
      .filter(Boolean)
      .map(Number);
  },
});

export const orgTypeEnum = pgEnum('org_type', ['client', 'provider', 'landu_internal']);
export const memberRoleEnum = pgEnum('member_role', [
  'buyer_admin',
  'buyer_approver',
  'finance_viewer',
  'provider_owner',
  'provider_tech',
  'landu_mediator',
  'landu_admin',
]);
export const challengeStatusEnum = pgEnum('challenge_status', [
  'draft',
  'qualified_published',
  'evaluating_top3',
  'top3_delivered',
  'closed_won',
  'closed_lost',
  'ghosted',
]);
export const milestoneStateEnum = pgEnum('milestone_state', [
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
export const accountKindEnum = pgEnum('account_kind', ['asset', 'liability', 'revenue', 'expense']);

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  type: orgTypeEnum('type').notNull(),
  legalName: text('legal_name').notNull(),
  taxId: text('tax_id').notNull().unique(),
  countryCode: char('country_code', { length: 2 }).notNull().default('ES'),
  employeeBand: text('employee_band'),
  ssoEnabled: boolean('sso_enabled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const memberships = pgTable(
  'memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    role: memberRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique('memberships_user_org_uniq').on(table.userId, table.organizationId)],
);

export const verticalPacks = pgTable('vertical_packs', {
  id: text('id').primaryKey(),
  version: integer('version').notNull().default(1),
  displayName: text('display_name').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  briefSchema: jsonb('brief_schema').notNull(),
  proposalTemplateSchema: jsonb('proposal_template_schema').notNull(),
  knockoutRules: jsonb('knockout_rules').notNull(),
  rubricWeights: jsonb('rubric_weights').notNull(),
  defaultMilestonesBlueprint: jsonb('default_milestones_blueprint').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const providerProfiles = pgTable('provider_profiles', {
  organizationId: uuid('organization_id')
    .primaryKey()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  teamSize: integer('team_size').notNull(),
  seniorRatio: numeric('senior_ratio', { precision: 4, scale: 2 }).notNull(),
  declaredBlendedRateEur: numeric('declared_blended_rate_eur', { precision: 8, scale: 2 }).notNull(),
  rcInsuranceVerified: boolean('rc_insurance_verified').notNull().default(false),
  rcPolicyLimitEur: integer('rc_policy_limit_eur'),
  kybEscrowStatus: text('kyb_escrow_status').notNull().default('pending'),
  externalPspAccountId: text('external_psp_account_id'),
  referenceAuditScore: numeric('reference_audit_score', { precision: 4, scale: 2 }).notNull().default('0'),
  completedProjectsCount: integer('completed_projects_count').notNull().default(0),
  historicalLanduScore: numeric('historical_landu_score', { precision: 4, scale: 2 }).notNull().default('0'),
  consecutiveLosses: integer('consecutive_losses').notNull().default(0),
  quarterlyCapacitySlots: integer('quarterly_capacity_slots').notNull().default(2),
  verticalIds: text('vertical_ids').array().notNull().default([]),
  erpConnectors: text('erp_connectors').array().notNull().default([]),
  capabilitiesEmbedding: vector1536('capabilities_embedding'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const challenges = pgTable('challenges', {
  id: uuid('id').defaultRandom().primaryKey(),
  clientOrgId: uuid('client_org_id')
    .notNull()
    .references(() => organizations.id),
  verticalId: text('vertical_id')
    .notNull()
    .references(() => verticalPacks.id),
  publicCode: text('public_code').notNull().unique(),
  painScore: integer('pain_score').notNull(),
  commitmentMode: text('commitment_mode').notNull(),
  budgetMinCents: bigint('budget_min_cents', { mode: 'number' }).notNull(),
  budgetMaxCents: bigint('budget_max_cents', { mode: 'number' }).notNull(),
  targetWeeks: integer('target_weeks').notNull(),
  structuredBrief: jsonb('structured_brief').notNull(),
  briefEmbedding: vector1536('brief_embedding'),
  status: challengeStatusEnum('status').notNull().default('draft'),
  landuHoursSpent: numeric('landu_hours_spent', { precision: 5, scale: 2 }).notNull().default('0'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  top3DeliveredAt: timestamp('top3_delivered_at', { withTimezone: true }),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const proposals = pgTable(
  'proposals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    challengeId: uuid('challenge_id')
      .notNull()
      .references(() => challenges.id, { onDelete: 'cascade' }),
    providerOrgId: uuid('provider_org_id')
      .notNull()
      .references(() => organizations.id),
    fixedPriceCents: bigint('fixed_price_cents', { mode: 'number' }).notNull(),
    estimatedHours: integer('estimated_hours').notNull(),
    monthlyRunCostCents: bigint('monthly_run_cost_cents', { mode: 'number' }).notNull().default(0),
    deliveryWeeks: integer('delivery_weeks').notNull(),
    warrantyWeeks: integer('warranty_weeks').notNull(),
    structuredProposal: jsonb('structured_proposal').notNull(),
    knockoutPassed: boolean('knockout_passed').notNull().default(true),
    knockoutReasons: text('knockout_reasons').array().notNull().default([]),
    parityPenaltyPoints: numeric('parity_penalty_points', { precision: 4, scale: 2 }).notNull().default('0'),
    scoreTech35: numeric('score_tech_35', { precision: 4, scale: 2 }).default('0'),
    scoreHistory25: numeric('score_history_25', { precision: 4, scale: 2 }).default('0'),
    scoreViability25: numeric('score_viability_25', { precision: 4, scale: 2 }).default('0'),
    scoreClarity15: numeric('score_clarity_15', { precision: 4, scale: 2 }).default('0'),
    totalScore100: numeric('total_score_100', { precision: 5, scale: 2 }).default('0'),
    llmEvalTraceId: text('llm_eval_trace_id'),
    humanOverrideDelta: numeric('human_override_delta', { precision: 5, scale: 2 }).default('0'),
    humanOverrideReason: text('human_override_reason'),
    selectedInTop3: boolean('selected_in_top3').notNull().default(false),
    isWinner: boolean('is_winner').notNull().default(false),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique('proposals_challenge_provider_uniq').on(table.challengeId, table.providerOrgId)],
);

export const milestones = pgTable(
  'milestones',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    challengeId: uuid('challenge_id')
      .notNull()
      .references(() => challenges.id),
    proposalId: uuid('proposal_id')
      .notNull()
      .references(() => proposals.id),
    milestoneNumber: integer('milestone_number').notNull(),
    weightPct: integer('weight_pct').notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    state: milestoneStateEnum('state').notNull().default('PENDING_FUNDING'),
    plannedDueDate: date('planned_due_date').notNull(),
    escrowViban: text('escrow_viban'),
    escrowFundedAt: timestamp('escrow_funded_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    silentApprovalDeadlineAt: timestamp('silent_approval_deadline_at', { withTimezone: true }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    settledAt: timestamp('settled_at', { withTimezone: true }),
    disputeOpenedCount: integer('dispute_opened_count').notNull().default(0),
  },
  (table) => [unique('milestones_proposal_number_uniq').on(table.proposalId, table.milestoneNumber)],
);

export const ledgerAccounts = pgTable('ledger_accounts', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
  kind: accountKindEnum('kind').notNull(),
  currency: char('currency', { length: 3 }).notNull().default('EUR'),
});

export const ledgerTransactions = pgTable('ledger_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  externalPspRef: text('external_psp_ref'),
  milestoneId: uuid('milestone_id').references(() => milestones.id),
  description: text('description').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const ledgerEntries = pgTable('ledger_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  transactionId: uuid('transaction_id')
    .notNull()
    .references(() => ledgerTransactions.id, { onDelete: 'restrict' }),
  accountCode: text('account_code')
    .notNull()
    .references(() => ledgerAccounts.code),
  organizationId: uuid('organization_id').references(() => organizations.id),
  amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const challengeInvitations = pgTable(
  'challenge_invitations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    challengeId: uuid('challenge_id')
      .notNull()
      .references(() => challenges.id, { onDelete: 'cascade' }),
    providerOrgId: uuid('provider_org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('invited'),
    invitedAt: timestamp('invited_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [unique('invitations_challenge_provider_uniq').on(table.challengeId, table.providerOrgId)],
);

export const qaMessages = pgTable('qa_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  challengeId: uuid('challenge_id')
    .notNull()
    .references(() => challenges.id, { onDelete: 'cascade' }),
  authorOrgId: uuid('author_org_id')
    .notNull()
    .references(() => organizations.id),
  authorRole: text('author_role').notNull(),
  bodySanitized: text('body_sanitized').notNull(),
  dlpFlagged: boolean('dlp_flagged').notNull().default(false),
  broadcastToInvited: boolean('broadcast_to_invited').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sowContracts = pgTable('sow_contracts', {
  id: uuid('id').defaultRandom().primaryKey(),
  challengeId: uuid('challenge_id')
    .notNull()
    .references(() => challenges.id),
  winningProposalId: uuid('winning_proposal_id')
    .notNull()
    .references(() => proposals.id),
  clientOrgId: uuid('client_org_id')
    .notNull()
    .references(() => organizations.id),
  providerOrgId: uuid('provider_org_id')
    .notNull()
    .references(() => organizations.id),
  eidasEnvelopeId: text('eidas_envelope_id').notNull().unique(),
  pdfStorageKey: text('pdf_storage_key').notNull(),
  pdfSha256: text('pdf_sha256').notNull(),
  clientSignedAt: timestamp('client_signed_at', { withTimezone: true }),
  providerSignedAt: timestamp('provider_signed_at', { withTimezone: true }),
  status: text('status').notNull().default('pending_signatures'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const landuInvoices = pgTable('landu_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  milestoneId: uuid('milestone_id')
    .notNull()
    .references(() => milestones.id),
  providerOrgId: uuid('provider_org_id')
    .notNull()
    .references(() => organizations.id),
  commissionNetCents: bigint('commission_net_cents', { mode: 'number' }).notNull(),
  vatRateBps: integer('vat_rate_bps').notNull().default(2100),
  vatCents: bigint('vat_cents', { mode: 'number' }).notNull(),
  totalCents: bigint('total_cents', { mode: 'number' }).notNull(),
  verifactuChainHash: text('verifactu_chain_hash').notNull(),
  issuedAt: timestamp('issued_at', { withTimezone: true }).notNull().defaultNow(),
});

export const disputes = pgTable('disputes', {
  id: uuid('id').defaultRandom().primaryKey(),
  milestoneId: uuid('milestone_id')
    .notNull()
    .references(() => milestones.id),
  openedByOrgId: uuid('opened_by_org_id')
    .notNull()
    .references(() => organizations.id),
  reason: text('reason').notNull(),
  evidenceUrls: text('evidence_urls').array().notNull().default([]),
  mediatorVerdict: text('mediator_verdict'),
  mediatorNotes: text('mediator_notes'),
  clientRefundCents: bigint('client_refund_cents', { mode: 'number' }).default(0),
  openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
  deadline72hAt: timestamp('deadline_72h_at', { withTimezone: true }).notNull(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
});

export const opsTimeLogs = pgTable('ops_time_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  challengeId: uuid('challenge_id')
    .notNull()
    .references(() => challenges.id, { onDelete: 'cascade' }),
  phase: text('phase').notNull(),
  hoursDelta: numeric('hours_delta', { precision: 5, scale: 2 }).notNull(),
  note: text('note').notNull(),
  loggedByUserId: uuid('logged_by_user_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
