# Despliegue Producción UE & Runbook QA (`infra/`)

## 1. Requisitos previos
- PostgreSQL 16 con `pgvector` en `eu-central-1` (Frankfurt).
- Variables de entorno secretas en Fly.io (`fly secrets set ...`):
  - `DATABASE_URL`
  - `LANDU_JWT_SECRET`
  - `ESCROW_WEBHOOK_SECRET`
  - `STRIPE_SECRET_KEY` / `MANGOPAY_API_KEY`
  - `LLM_EU_API_KEY` (endpoint `eu-central-1` con acuerdo ZDR)

## 2. Migraciones y Seed Idempotente
```bash
pnpm --filter @landu/db run migrate
pnpm --filter @landu/db run seed
```

## 3. Despliegue API (Fly.io Frankfurt `fra`)
```bash
fly deploy --config infra/fly.api.toml --region fra
```

## 4. Despliegue Web SSR (Vercel Frankfurt `fra1`)
```bash
vercel deploy --prod --local-config infra/vercel.web.json
```

## 5. Validación E2E, Auditoría RLS y Smoke Test Producción UE
```bash
# Suite E2E completa (ciclo de vida 9 fases + auditoría ZDR/RBAC)
pnpm --filter @landu/api exec tsx --test ../../e2e/lifecycle-and-security.e2e.test.ts

# Auditoría RLS y Trigger Ledger contra PostgreSQL 16
DATABASE_URL="$DATABASE_URL" pnpm --filter @landu/db exec tsx --test ../../e2e/postgres-rls-audit.e2e.test.ts

# Smoke test HTTP contra instancias desplegadas
API_BASE_URL=https://api.landu.es WEB_BASE_URL=https://landu.es node e2e/smoke-prod-eu.mjs
```
