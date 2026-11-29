-- ============================================================================
-- Landu B2B Managed Marketplace — Core Schema + Multi-Tenant RLS + Ledger
-- Target: PostgreSQL 16+ / Supabase EU (Frankfurt eu-central-1)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ----------------------------------------------------------------------------
-- 1. IDENTITY, ORGANIZATIONS & MULTI-TENANT RBAC
-- ----------------------------------------------------------------------------
CREATE TYPE org_type AS ENUM ('client', 'provider', 'landu_internal');
CREATE TYPE member_role AS ENUM (
    'buyer_admin',
    'buyer_approver',
    'finance_viewer',
    'provider_owner',
    'provider_tech',
    'landu_mediator',
    'landu_admin'
);

CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type org_type NOT NULL,
    legal_name TEXT NOT NULL,
    tax_id TEXT UNIQUE NOT NULL,
    country_code CHAR(2) NOT NULL DEFAULT 'ES',
    employee_band TEXT,
    sso_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    role member_role NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, organization_id)
);

-- ----------------------------------------------------------------------------
-- 2. DATA-DRIVEN MULTI-VERTICAL CONFIGURATION (VERTICAL PACKS)
-- ----------------------------------------------------------------------------
CREATE TABLE vertical_packs (
    id TEXT PRIMARY KEY,                            -- e.g. 'automation-ai-es'
    version INT NOT NULL DEFAULT 1,
    display_name TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    brief_schema JSONB NOT NULL,
    proposal_template_schema JSONB NOT NULL,
    knockout_rules JSONB NOT NULL,
    rubric_weights JSONB NOT NULL,
    default_milestones_blueprint JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. SUPPLY: VETTED BOUTIQUE PROVIDERS (WITH COLD-START & ANTI-BURNOUT DATA)
-- ----------------------------------------------------------------------------
CREATE TABLE provider_profiles (
    organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
    team_size INT NOT NULL CHECK (team_size >= 1),
    senior_ratio NUMERIC(4,2) NOT NULL CHECK (senior_ratio BETWEEN 0 AND 1),
    declared_blended_rate_eur NUMERIC(8,2) NOT NULL CHECK (declared_blended_rate_eur > 0),
    rc_insurance_verified BOOLEAN NOT NULL DEFAULT FALSE,
    rc_policy_limit_eur INT,
    kyb_escrow_status TEXT NOT NULL DEFAULT 'pending' CHECK (kyb_escrow_status IN ('pending', 'verified', 'rejected')),
    external_psp_account_id TEXT,                   -- Stripe Connect acct_... or Mangopay User/Wallet ID
    reference_audit_score NUMERIC(4,2) NOT NULL DEFAULT 0 CHECK (reference_audit_score BETWEEN 0 AND 20),
    completed_projects_count INT NOT NULL DEFAULT 0,
    historical_landu_score NUMERIC(4,2) NOT NULL DEFAULT 0 CHECK (historical_landu_score BETWEEN 0 AND 25),
    consecutive_losses INT NOT NULL DEFAULT 0,      -- Anti-burnout alert if >= 4
    quarterly_capacity_slots INT NOT NULL DEFAULT 2,
    vertical_ids TEXT[] NOT NULL DEFAULT '{}',
    erp_connectors TEXT[] NOT NULL DEFAULT '{}',
    capabilities_embedding VECTOR(1536),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. DEMAND: CHALLENGES & STANDARDIZED AI BRIEFS
-- ----------------------------------------------------------------------------
CREATE TYPE challenge_status AS ENUM (
    'draft',
    'qualified_published',
    'evaluating_top3',
    'top3_delivered',
    'closed_won',
    'closed_lost',
    'ghosted'
);

CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_org_id UUID NOT NULL REFERENCES organizations(id),
    vertical_id TEXT NOT NULL REFERENCES vertical_packs(id),
    public_code TEXT UNIQUE NOT NULL,               -- e.g. 'LND-2026-042' (anonymized)
    pain_score INT NOT NULL CHECK (pain_score BETWEEN 0 AND 20),
    commitment_mode TEXT NOT NULL CHECK (commitment_mode IN ('agenda_lock', 'refundable_deposit_300')),
    budget_min_cents BIGINT NOT NULL,
    budget_max_cents BIGINT NOT NULL,
    target_weeks INT NOT NULL,
    structured_brief JSONB NOT NULL,
    brief_embedding VECTOR(1536),
    status challenge_status NOT NULL DEFAULT 'draft',
    landu_hours_spent NUMERIC(5,2) NOT NULL DEFAULT 0,
    published_at TIMESTAMPTZ,
    top3_delivered_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. PROPOSALS & AUDITABLE TOP 3 SCORING (BLIND SCORING + HITL LOGS)
-- ----------------------------------------------------------------------------
CREATE TABLE proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    provider_org_id UUID NOT NULL REFERENCES organizations(id),
    fixed_price_cents BIGINT NOT NULL CHECK (fixed_price_cents > 0),
    estimated_hours INT NOT NULL CHECK (estimated_hours > 0),
    monthly_run_cost_cents BIGINT NOT NULL DEFAULT 0,
    delivery_weeks INT NOT NULL CHECK (delivery_weeks > 0),
    warranty_weeks INT NOT NULL CHECK (warranty_weeks >= 0),
    structured_proposal JSONB NOT NULL,
    knockout_passed BOOLEAN NOT NULL DEFAULT TRUE,
    knockout_reasons TEXT[] NOT NULL DEFAULT '{}',
    parity_penalty_points NUMERIC(4,2) NOT NULL DEFAULT 0,
    score_tech_35 NUMERIC(4,2) DEFAULT 0,
    score_history_25 NUMERIC(4,2) DEFAULT 0,
    score_viability_25 NUMERIC(4,2) DEFAULT 0,
    score_clarity_15 NUMERIC(4,2) DEFAULT 0,
    total_score_100 NUMERIC(5,2) DEFAULT 0,
    llm_eval_trace_id TEXT,                         -- Langfuse trace reference
    human_override_delta NUMERIC(5,2) DEFAULT 0,
    human_override_reason TEXT,
    selected_in_top3 BOOLEAN NOT NULL DEFAULT FALSE,
    is_winner BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (challenge_id, provider_org_id)
);

-- ----------------------------------------------------------------------------
-- 6. MILESTONES & EXECUTION MOAT TIMESTAMPS
-- ----------------------------------------------------------------------------
CREATE TYPE milestone_state AS ENUM (
    'PENDING_FUNDING',
    'ESCROW_FUNDED',
    'IN_PROGRESS',
    'DELIVERED_REVIEW',
    'APPROVED',
    'AUTO_APPROVED_5D',
    'DISPUTE_72H',
    'PUNCH_LIST',
    'PARTIAL_REFUND',
    'SETTLED_90_10'
);

CREATE TABLE milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id),
    proposal_id UUID NOT NULL REFERENCES proposals(id),
    milestone_number INT NOT NULL CHECK (milestone_number BETWEEN 1 AND 4),
    weight_pct INT NOT NULL CHECK (weight_pct BETWEEN 1 AND 100),
    amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
    state milestone_state NOT NULL DEFAULT 'PENDING_FUNDING',
    planned_due_date DATE NOT NULL,
    escrow_viban TEXT,
    escrow_funded_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    silent_approval_deadline_at TIMESTAMPTZ,        -- +5 business days from delivered_at
    approved_at TIMESTAMPTZ,
    settled_at TIMESTAMPTZ,
    dispute_opened_count INT NOT NULL DEFAULT 0,
    UNIQUE (proposal_id, milestone_number)
);

-- ----------------------------------------------------------------------------
-- 7. IMMUTABLE DOUBLE-ENTRY FINANCIAL LEDGER (DEBITS = CREDITS)
-- ----------------------------------------------------------------------------
CREATE TYPE account_kind AS ENUM ('asset', 'liability', 'revenue', 'expense');

CREATE TABLE ledger_accounts (
    code TEXT PRIMARY KEY,                          -- e.g. 'ESCROW_CASH_SEPA', 'CLIENT_ESCROW_LIABILITY', 'PROVIDER_PAYABLE', 'LANDU_FEE_REVENUE'
    name TEXT NOT NULL,
    kind account_kind NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'EUR'
);

INSERT INTO ledger_accounts (code, name, kind) VALUES
    ('PSP_ESCROW_CASH', 'Fondos Segregados en Entidad EMI (vIBAN SEPA)', 'asset'),
    ('CLIENT_ESCROW_LIABILITY', 'Pasivo Custodia Hitos de Clientes', 'liability'),
    ('CLIENT_DEPOSIT_300_LIABILITY', 'Pasivo Depósitos de Seriedad Reembolsables (300 EUR)', 'liability'),
    ('PROVIDER_PAYABLE_90', 'Saldo Liquidable a Proveedores (90%)', 'liability'),
    ('LANDU_COMMISSION_REVENUE', 'Ingresos Comisión Éxito Landu (10%)', 'revenue'),
    ('LANDU_VERIFACTU_VAT_PAYABLE', 'IVA Repercutido sobre Comisión Landu', 'liability');

CREATE TABLE ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key TEXT UNIQUE NOT NULL,           -- Prevents duplicate webhook postings
    external_psp_ref TEXT,
    milestone_id UUID REFERENCES milestones(id),
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES ledger_transactions(id) ON DELETE RESTRICT,
    account_code TEXT NOT NULL REFERENCES ledger_accounts(code),
    organization_id UUID REFERENCES organizations(id),
    amount_cents BIGINT NOT NULL CHECK (amount_cents <> 0), -- Positive = Debit, Negative = Credit
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce zero-sum invariant per ledger transaction at COMMIT time
CREATE OR REPLACE FUNCTION verify_ledger_transaction_balanced()
RETURNS TRIGGER AS $$
DECLARE
    tx_sum BIGINT;
BEGIN
    SELECT COALESCE(SUM(amount_cents), 0) INTO tx_sum
    FROM ledger_entries
    WHERE transaction_id = NEW.transaction_id;

    IF tx_sum <> 0 THEN
        RAISE EXCEPTION 'Ledger transaction % is unbalanced (sum=% cents)', NEW.transaction_id, tx_sum;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_ledger_balanced
AFTER INSERT OR UPDATE ON ledger_entries
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION verify_ledger_transaction_balanced();

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (MULTI-TENANT ISOLATION)
-- ----------------------------------------------------------------------------
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

-- Example RLS policy: clients only see their own challenges; providers only see proposals they submitted
CREATE POLICY client_own_challenges ON challenges
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM memberships m
            WHERE m.user_id = auth.uid()
              AND (m.organization_id = challenges.client_org_id OR m.role IN ('landu_admin', 'landu_mediator'))
        )
    );

CREATE POLICY provider_own_proposals ON proposals
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM memberships m
            WHERE m.user_id = auth.uid()
              AND (
                m.organization_id = proposals.provider_org_id
                OR m.role IN ('landu_admin', 'landu_mediator')
                OR (
                    proposals.selected_in_top3 = TRUE
                    AND EXISTS (
                        SELECT 1 FROM challenges c
                        WHERE c.id = proposals.challenge_id AND c.client_org_id = m.organization_id
                    )
                )
              )
        )
    );
