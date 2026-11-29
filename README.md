# Landu Platform

**Managed Marketplace B2B** impulsado por IA para conectar empresas PYME/Mid-Market con boutiques técnicas verificadas mediante un flujo estandarizado: **AI Brief Builder → Licitación privada (6–8 boutiques) → Algoritmo Híbrido Top 3 (100 pts) → MSA/SOW + Escrow SEPA por 4 hitos (`20/40/30/10`)**.

## Arquitectura Objetivo (Monorepo TypeScript)

- **`apps/web`** (`Next.js` App Router): Capa de presentación, Landing Dual, SEO Benchmarking y Portales Cliente/Proveedor/Mediación.
- **`apps/api`** (`NestJS` sobre Fastify): Único backend propietario de PostgreSQL/RLS, RBAC, LLM Gateway ZDR, webhooks idempotentes de Escrow y workflows duraderos (silencio positivo 5 días hábiles).
- **`packages/core`**: Reglas puras de dominio en TypeScript sin dependencias de framework (Top 3, ajuste Bayesiano *Cold-Start*, detector anti-inflación, máquina de estados y *Ledger* de partida doble).
- **`packages/contracts`**: Esquemas Zod compartidos entre frontend y backend.
- **`packages/db` + `supabase/migrations`**: PostgreSQL 16 (UE), `pgvector`, políticas RLS multi-tenant y *constraint triggers* del libro mayor contable.

## Estado Actual del Repositorio

- `packages/core/` — Núcleo de dominio verificado con tests unitarios (`npm test`).
- `supabase/migrations/0001_landu_core_and_ledger.sql` — Esquema SQL inicial con RLS y *Double-Entry Ledger*.
- `prototypes/mvp1/` — Prototipo interactivo HTML/CSS/JS de referencia visual y funcional.
- `docs/` — Dossier estratégico, funcional, legal y técnico completo (`00` a `06`).
- `AGENTS.md` — Reglas estrictas de ejecución paralela para múltiples modelos/agentes de IA.

## Coordinación de Tareas (GitHub Issues & Project)

Todas las tareas están organizadas en **6 Olas (`Wave 0` a `Wave 5`)** con dependencias explícitas (`Blocked by #...`), etiquetas de dominio (`track:*`), nivel de modelo recomendado (`model:*`) y propiedad exclusiva de carpetas (`File Ownership`).

Ver el listado completo en la pestaña **Issues** o en `docs/06_github_project_backlog_multi_modelo.md`.
