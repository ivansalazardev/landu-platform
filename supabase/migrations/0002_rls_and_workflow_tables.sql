-- ============================================================================
-- Landu Platform — Extended RLS, Invitations, Anti-Leakage Q&A, SOW & Ops
-- ============================================================================

CREATE TABLE IF NOT EXISTS challenge_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    provider_org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'accepted', 'declined', 'submitted', 'expired')),
    invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE (challenge_id, provider_org_id)
);

CREATE TABLE IF NOT EXISTS qa_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    author_org_id UUID NOT NULL REFERENCES organizations(id),
    author_role TEXT NOT NULL CHECK (author_role IN ('provider', 'client', 'landu_mediator')),
    body_sanitized TEXT NOT NULL,
    dlp_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    broadcast_to_invited BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sow_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id),
    winning_proposal_id UUID NOT NULL REFERENCES proposals(id),
    client_org_id UUID NOT NULL REFERENCES organizations(id),
    provider_org_id UUID NOT NULL REFERENCES organizations(id),
    eidas_envelope_id TEXT UNIQUE NOT NULL,
    pdf_storage_key TEXT NOT NULL,
    pdf_sha256 TEXT NOT NULL,
    client_signed_at TIMESTAMPTZ,
    provider_signed_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'pending_signatures' CHECK (status IN ('pending_signatures', 'partially_signed', 'executed', 'voided')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS landu_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT UNIQUE NOT NULL,
    milestone_id UUID NOT NULL REFERENCES milestones(id),
    provider_org_id UUID NOT NULL REFERENCES organizations(id),
    commission_net_cents BIGINT NOT NULL CHECK (commission_net_cents > 0),
    vat_rate_bps INT NOT NULL DEFAULT 2100,
    vat_cents BIGINT NOT NULL CHECK (vat_cents >= 0),
    total_cents BIGINT NOT NULL CHECK (total_cents > 0),
    verifactu_chain_hash TEXT NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    milestone_id UUID NOT NULL REFERENCES milestones(id),
    opened_by_org_id UUID NOT NULL REFERENCES organizations(id),
    reason TEXT NOT NULL,
    evidence_urls TEXT[] NOT NULL DEFAULT '{}',
    mediator_verdict TEXT CHECK (mediator_verdict IN ('PUNCH_LIST', 'APPROVED', 'PARTIAL_REFUND')),
    mediator_notes TEXT,
    client_refund_cents BIGINT DEFAULT 0,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deadline_72h_at TIMESTAMPTZ NOT NULL,
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ops_time_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    phase TEXT NOT NULL,
    hours_delta NUMERIC(5,2) NOT NULL CHECK (hours_delta > 0),
    note TEXT NOT NULL,
    logged_by_user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS Policy for Milestones (multi-tenant isolation)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'milestones' AND policyname = 'milestone_tenant_access'
    ) THEN
        CREATE POLICY milestone_tenant_access ON milestones
            FOR SELECT
            USING (
                EXISTS (
                    SELECT 1 FROM memberships m
                    JOIN challenges c ON c.id = milestones.challenge_id
                    JOIN proposals p ON p.id = milestones.proposal_id
                    WHERE m.user_id = auth.uid()
                      AND (
                        m.organization_id = c.client_org_id
                        OR m.organization_id = p.provider_org_id
                        OR m.role IN ('landu_admin', 'landu_mediator')
                      )
                )
            );
    END IF;
END
$$;
