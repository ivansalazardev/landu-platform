# AGENTS.md — Protocolo de Coordinación Multi-Modelo (Landu Platform)

Este repositorio está diseñado para ser desarrollado de forma coordinada y paralela por **múltiples modelos y agentes de IA** bajo supervisión del CTO.

## Reglas Obligatorias Antes de Escribir Código

1. **Verificar Estado y Dependencias en la Issue:**
   - Solo trabaja en una Issue etiquetada con `status:ready`.
   - Comprueba que **todas** las Issues listadas en `Blocked by` estén en estado `Closed` (`Done`) en `main`.
2. **Aislamiento de Rama (*Branching*):**
   - Crea siempre una rama desde `main` actualizada: `git checkout -b feat/T-XX-short-slug`.
3. **Respeto Estricto de `File Ownership`:**
   - Cada Issue especifica las rutas exactas donde tienes permiso para crear/modificar archivos.
   - **Prohibido** editar archivos fuera de tu `File Ownership` en el mismo PR para evitar conflictos de *merge* con otros modelos que trabajan en paralelo en la misma Wave.
   - Si necesitas un cambio en `packages/contracts` o `packages/db`, documenta la petición o coordina un PR atómico previo antes de continuar.
4. **Reglas Arquitectónicas Inmutables:**
   - **Separación `Next.js` (`apps/web`) vs `NestJS` (`apps/api`):** `apps/web` es exclusivamente presentación/SEO. Nunca conectes Next.js directamente a PostgreSQL ni metas lógica de negocio o webhooks en Route Handlers.
   - **Núcleo Puro (`packages/core`):** Cero dependencias de NestJS, Next.js o SDKs HTTP. Toda la matemática de dominio (Top 3, fórmula Bayesiana, paridad tarifaria, máquina de estados y asientos de partida doble) vive aquí con tests unitarios.
   - **Invariante Financiero (*Ledger*):** Todo movimiento de dinero es un asiento inmutable de partida doble cuya suma de `amount_cents` es exactamente `0` y usa `idempotency_key`.
   - **Privacidad IA (ZDR UE):** Nunca envíes PII (nombre real de empresa, emails, teléfonos) a APIs de LLM sin sanitizar previamente (`sanitizeForBlindScoring`).
5. **Definición de Terminado (*Definition of Done*):**
   - Ejecuta `typecheck`, `lint` y `test` en los paquetes afectados y pega la salida limpia en la descripción del PR.
   - Usa `Closes #XX` en el cuerpo del PR para cerrar la Issue automáticamente al hacer merge.

## Mapa de Documentación del Proyecto (`docs/`)

- `docs/00_lean_business_plan_maestro.md` — Visión Lean Startup, hipótesis y Stage-Gates.
- `docs/02_producto_mvp_ai_brief_y_rubrica_top3.md` — Especificación funcional del *AI Brief Builder* y rúbrica de 100 pts.
- `docs/03_arquitectura_legal_escrow_y_operaciones.md` — MSA/SOW, hitos 20/40/30/10, silencio positivo 5 días hábiles y mediación 72h.
- `docs/05_arquitectura_tecnica_y_escala.md` — Blueprint de Monolito Modular (`Next.js + NestJS + PostgreSQL/RLS + Trigger.dev`).
- `docs/06_github_project_backlog_multi_modelo.md` — Grafo completo de dependencias (Waves 0 a 5).
