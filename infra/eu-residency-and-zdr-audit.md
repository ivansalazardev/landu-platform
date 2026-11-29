# Auditoría de Residencia UE, ZDR IA y Seguridad Multi-Tenant (Landu V1)

## 1. Residencia de Datos (100% Espacio Económico Europeo)
- **API NestJS (`@landu/api`):** Región fijada en Frankfurt (`fra` / `eu-central-1`), verificado en `infra/fly.api.toml`.
- **Frontend Next.js (`@landu/web`):** Despliegue fijado en Frankfurt (`fra1`), verificado en `infra/vercel.web.json`. Sin acceso directo a PostgreSQL ni lógica de webhooks.
- **PostgreSQL 16 + `pgvector`:** Región `eu-central-1` (Frankfurt). Migraciones idempotentes (`supabase/migrations/0000_auth_shim.sql` -> `0002_rls_and_workflow_tables.sql`).
- **Almacenamiento Documental (SOW PDFs, Evidencias Hitos):** Cloudflare R2 con jurisdicción EU (`landu-eu-frankfurt`) y hash SHA-256 inmutable por sobre eIDAS.

## 2. Privacidad IA — Zero Data Retention (ZDR UE)
- Todos los prompts enviados desde `BriefingService` y `ScoringService` pasan por sanitización determinista (`sanitizeForBlindScoring` / `sanitizePromptStrict`) **antes** de despacharse al gateway LLM UE (`eu-central-1`).
- Verificado automáticamente en `apps/api/test/briefing.test.ts` y `e2e/lifecycle-and-security.e2e.test.ts`: emails, teléfonos, CIFs y razones sociales nunca llegan al payload LLM ni al Markdown anonimizado.
- Trazabilidad completa de evaluación ciega mediante `langfuseTraceId` (`lf_trace_*`).

## 3. Aislamiento Multi-Tenant (JWT + RBAC + PostgreSQL RLS)
- `JwtAuthGuard` (HS256) + `RolesGuard` (`@Roles(...)`) + `TenantContextInterceptor` (`AsyncLocalStorage` + `SET LOCAL app.current_org_id`).
- Políticas RLS activas (`relrowsecurity = true`) en `challenges`, `proposals` y `milestones` auditadas contra PostgreSQL 16 en `e2e/postgres-rls-audit.e2e.test.ts`.
- Accesos cruzados entre organizaciones devuelven `403 Forbidden`; proveedores no invitados no pueden enviar propuestas (`403 Forbidden`); auto-aprobación KYB bloqueada (`403 Forbidden`).

## 4. Invariante Financiero (*Double-Entry Ledger* & Escrow)
- Toda entrada en `ledger_entries` requiere `idempotency_key` única y el trigger diferido `trg_ledger_balanced` garantiza `SUM(amount_cents) = 0` por `transaction_id` en el `COMMIT`.
- Webhooks de Escrow validados mediante firma HMAC-SHA256 (`x-landu-webhook-signature`), rechazando firmas inválidas con `401 Unauthorized` y deduplicando reintentos idempotentes.
- Soporta migración sin tiempo de inactividad de `ProductionStripeConnectAdapter` a `ProductionMangopayVibanAdapter` mediante feature flag por organización.

## 5. Data Moat Público (k-anonimato)
- Los endpoints públicos `/analytics/benchmark` y `/analytics/ers-summary` aplican estrictamente umbral `k >= 5` (`HAVING COUNT(*) >= 5` en vistas SQL) con rollup automático a cohorte de proceso si una combinación ERP/proceso no alcanza `n = 5`, garantizando cero exposición PII.
