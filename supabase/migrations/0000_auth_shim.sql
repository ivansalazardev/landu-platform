-- ============================================================================
-- Local / Standalone PostgreSQL 16 compatibility shim for Supabase auth.uid()
-- In Supabase Cloud, auth.uid() already exists; DO block preserves it safely.
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS auth;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'auth' AND p.proname = 'uid'
    ) THEN
        CREATE FUNCTION auth.uid() RETURNS UUID AS $fn$
            SELECT NULLIF(current_setting('app.current_user_id', true), '')::UUID;
        $fn$ LANGUAGE SQL STABLE;
    END IF;
END
$$;
