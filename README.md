# Landu Platform

**Managed Marketplace B2B** impulsado por IA para conectar empresas PYME/Mid-Market con boutiques técnicas verificadas mediante un flujo estandarizado: **AI Brief Builder → Licitación privada (6–8 boutiques) → Algoritmo Híbrido Top 3 (100 pts) → MSA/SOW + Escrow SEPA por 4 hitos (`20/40/30/10`)**.

## Arquitectura Objetivo (Monorepo TypeScript)

- **`apps/web`** (`Next.js` App Router): Capa de presentación, Landing Dual, SEO Benchmarking y Portales Cliente/Proveedor/Mediación.
- **`apps/api`** (`NestJS` sobre Fastify): Único backend propietario de PostgreSQL/RLS, RBAC, LLM Gateway ZDR, webhooks idempotentes de Escrow y workflows duraderos (silencio positivo 5 días hábiles).
- **`packages/core`**: Reglas puras de dominio en TypeScript sin dependencias de framework (Top 3, ajuste Bayesiano _Cold-Start_, detector anti-inflación, máquina de estados y _Ledger_ de partida doble).
- **`packages/contracts`**: Esquemas Zod compartidos entre frontend y backend.
- **`packages/db` + `supabase/migrations`**: PostgreSQL 16 (UE), `pgvector`, políticas RLS multi-tenant y _constraint triggers_ del libro mayor contable.

## Estado Actual del Repositorio

- `packages/core/` — Núcleo de dominio verificado con tests unitarios (`npm test`).
- `supabase/migrations/0001_landu_core_and_ledger.sql` — Esquema SQL inicial con RLS y _Double-Entry Ledger_.
- `prototypes/mvp1/` — Prototipo interactivo HTML/CSS/JS de referencia visual y funcional.
- `docs/` — Dossier estratégico, funcional, legal y técnico completo (`00` a `06`).
- `AGENTS.md` — Reglas de trabajo y calidad.

## Cómo se trabaja

Las reglas de trabajo y calidad están en [`AGENTS.md`](AGENTS.md). El reparto por olas de `docs/06_github_project_backlog_multi_modelo.md` corresponde a la demo y ya no se aplica.
