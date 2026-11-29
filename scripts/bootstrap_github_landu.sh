#!/usr/bin/env bash
set -euo pipefail

REPO="${1:-ivansalazardev/landu-platform}"

echo "==> Creating Labels on ${REPO}..."
create_label() {
  gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force
}

# Waves
create_label "wave:0-foundation" "0E5A47" "Wave 0: Monorepo, DB, Contracts & Core"
create_label "wave:1-core"       "1D76DB" "Wave 1: Core Backend Modules & Web Shell (Parallel)"
create_label "wave:2-top3"       "5319E7" "Wave 2: Proposals, Anti-Leakage & Hybrid Top 3"
create_label "wave:3-escrow"     "B45309" "Wave 3: Escrow Ledger, Workflows & eIDAS Legal"
create_label "wave:4-portals"    "006B75" "Wave 4: Client/Provider Portals & Mediation Console"
create_label "wave:5-scale"      "24292F" "Wave 5: Mangopay, Data Moat SEO & E2E Production"

# Coordination Status
create_label "status:ready"      "1A7F37" "Unblocked — Ready for an AI model/agent to claim"
create_label "status:blocked"    "CF222E" "Waiting on upstream dependencies (Blocked by)"

# Domain Tracks (Parallel File Ownership)
create_label "track:infra-core"    "4C5560" "Monorepo, CI, DB, Core & Contracts"
create_label "track:api-identity"  "0969DA" "NestJS Identity, Multi-Tenant RBAC & KYB"
create_label "track:api-briefing"  "0969DA" "NestJS AI Brief Builder & LLM Gateway ZDR"
create_label "track:api-supply"    "0969DA" "NestJS Supply, pgvector Matching & Proposals"
create_label "track:api-scoring"   "8250DF" "NestJS Hybrid Top 3 Scoring & Langfuse HITL"
create_label "track:api-ledger"    "9A6700" "NestJS Double-Entry Ledger, Escrow & Contracts"
create_label "track:api-workflows" "9A6700" "Durable Workflows (5-day Silent Approval, Deadlines)"
create_label "track:web-ui"        "0A7E5C" "Next.js App Router Portals & Design System"
create_label "track:qa-security"   "A40E26" "Playwright E2E, RLS Pentest & EU Production"

# Recommended Model Tier
create_label "model:reasoning-architect" "6E40C9" "Best suited for high-reasoning architecture/financial models"
create_label "model:fullstack-coding"    "1F6FEB" "Best suited for fast full-stack TypeScript coding models"
create_label "model:frontend-ui"         "116329" "Best suited for UI/UX & Next.js frontend models"
create_label "model:qa-audit"            "B60205" "Best suited for E2E testing & security audit models"

# Effort
create_label "effort:S" "D4C5F9" "Small (2-4 hours, 1 atomic PR)"
create_label "effort:M" "BFDADC" "Medium (~1 day, 1 atomic PR)"
create_label "effort:L" "F9D0C4" "Large (2-3 days, 1 focused PR)"

echo "==> Creating 6 Milestones (Wave 0 to Wave 5)..."
create_milestone() {
  gh api --method POST "repos/${REPO}/milestones" -f title="$1" -f description="$2" >/dev/null 2>&1 || true
}

create_milestone "Wave 0: Foundation" "Monorepo Turborepo, PostgreSQL/RLS/Ledger & packages/core (Sequential Gate)"
create_milestone "Wave 1: Core Vertical" "NestJS Identity, Briefing, Supply & Next.js Landing (4 Parallel Tracks)"
create_milestone "Wave 2: Matching & Top 3" "Proposals, Anti-Leakage Q&A, Hybrid Top 3 Scoring & Brief UI (3 Parallel Tracks)"
create_milestone "Wave 3: Escrow & Legal" "Stripe Connect Ledger, 5-day Silent Approval Workflows & eIDAS SOW (3 Parallel Tracks)"
create_milestone "Wave 4: Portals & Ops" "Client Portal, Provider Portal & Landu Mediation Back-Office (3 Parallel Tracks)"
create_milestone "Wave 5: Scale & QA" "Mangopay vIBAN, Data Moat SEO Calculator & E2E Production Audit (3 Parallel Tracks)"

echo "==> Creating 19 Linked Issues (T-01 -> #1 ... T-19 -> #19)..."
create_issue() {
  local title="$1"
  local milestone="$2"
  local labels="$3"
  local body="$4"
  gh issue create --repo "$REPO" --title "$title" --milestone "$milestone" --label "$labels" --body "$body"
}

create_issue \
"[T-01] Inicializar Monorepo pnpm + Turborepo (apps/web, apps/api, packages/*) y CI" \
"Wave 0: Foundation" \
"wave:0-foundation,status:ready,track:infra-core,model:fullstack-coding,effort:S" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 0 (Punto de arranque — Única tarea \`status:ready\` inicial)
- **Blocked by:** Ninguna
- **Unblocks:** #2 (T-02), #3 (T-03), #7 (T-07)
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-01-monorepo-ci\`

## File Ownership (Escritura Exclusiva)
- \`package.json\`, \`pnpm-workspace.yaml\`, \`turbo.json\`, \`tsconfig.base.json\`
- \`.github/workflows/ci.yml\`
- Esqueletos iniciales en \`apps/web/\` (Next.js App Router) y \`apps/api/\` (NestJS sobre Fastify)

## Alcance Técnico
1. Configurar monorepo \`pnpm\` + \`Turborepo\` con pipelines \`build\`, \`typecheck\`, \`lint\`, \`test\`.
2. Inicializar \`apps/api\` con **NestJS + \`@nestjs/platform-fastify\` + \`nestjs-zod\`**, validación tipada de variables de entorno y \`GET /health\`.
3. Inicializar \`apps/web\` con **Next.js App Router** (TypeScript estricto), estrictamente sin acceso directo a BD ni lógica de negocio.
4. Configurar \`.github/workflows/ci.yml\` ejecutando \`pnpm turbo typecheck lint test\` en cada PR hacia \`main\`.

## Criterios de Aceptación (DoD)
- [ ] \`pnpm install && pnpm turbo typecheck test build\` finaliza con código 0.
- [ ] \`apps/api\` responde \`200 OK\` en \`GET /health\`.
- [ ] CI en GitHub Actions pasa en verde."

create_issue \
"[T-02] Paquete packages/db: Drizzle ORM, Migración PostgreSQL/RLS, pgvector y Ledger Partida Doble" \
"Wave 0: Foundation" \
"wave:0-foundation,status:blocked,track:infra-core,model:reasoning-architect,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 0 (Puede ejecutarse en paralelo con #3 tras cerrar #1)
- **Blocked by:** #1
- **Unblocks:** #4 (T-04), #5 (T-05), #6 (T-06), #11 (T-11)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-02-db-drizzle-rls-ledger\`

## File Ownership (Escritura Exclusiva)
- \`packages/db/**\`
- \`supabase/migrations/**\`
- \`docker-compose.yml\`

## Alcance Técnico
1. Integrar la migración base \`supabase/migrations/0001_landu_core_and_ledger.sql\` con **Drizzle ORM** (\`schema.ts\`, cliente tipado y scripts de migración).
2. Garantizar el *constraint trigger* diferido \`verify_ledger_transaction_balanced\` que impide confirmar asientos cuya suma sea distinta de \`0\`.
3. Configurar políticas **Row Level Security (RLS)** multi-tenant y script idempotente \`seed.ts\` con cuentas contables base y \`VerticalPack\` \`automation-ai-es\`.
4. Añadir \`docker-compose.yml\` con PostgreSQL 16 + \`pgvector\` para desarrollo y CI.

## Criterios de Aceptación (DoD)
- [ ] Migraciones y seed idempotentes sobre Postgres 16 + \`pgvector\`.
- [ ] Test de integración verificando que una transacción desbalanceada en \`ledger_entries\` falla en \`COMMIT\`."

create_issue \
"[T-03] Paquetes packages/contracts y packages/core: Reglas Puras de Dominio y Contratos Zod" \
"Wave 0: Foundation" \
"wave:0-foundation,status:blocked,track:infra-core,model:reasoning-architect,effort:S" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 0 (En paralelo con #2 tras cerrar #1)
- **Blocked by:** #1
- **Unblocks:** #4 (T-04), #5 (T-05), #6 (T-06), #7 (T-07), #9 (T-09)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-03-contracts-and-core\`

## File Ownership (Escritura Exclusiva)
- \`packages/contracts/**\`
- \`packages/core/**\`

## Alcance Técnico
1. Conectar \`packages/core\` al workspace de Turborepo preservando 0 dependencias de NestJS/Next.js (\`top3-engine.ts\`, \`milestone-state-machine.ts\`, \`escrow-adapter.ts\`, \`automation-ai-es.pack.ts\`).
2. Crear \`packages/contracts\` con DTOs Zod compartidos entre \`apps/api\` y \`apps/web\` (\`Brief\`, \`ProviderOnboarding\`, \`ProposalSubmission\`, \`Top3Comparison\`, \`MilestoneAction\`).

## Criterios de Aceptación (DoD)
- [ ] \`pnpm --filter @landu/core test\` y \`typecheck\` pasan al 100 %.
- [ ] Tanto \`apps/api\` como \`apps/web\` importan contratos desde \`@landu/contracts\`."

create_issue \
"[T-04] NestJS IdentityModule: Autenticación JWT, Organizaciones Multi-Tenant, RBAC y KYB Base" \
"Wave 1: Core Vertical" \
"wave:1-core,status:blocked,track:api-identity,model:reasoning-architect,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 1 (En paralelo con #5, #6 y #7)
- **Blocked by:** #2, #3
- **Unblocks:** #8 (T-08), #11 (T-11)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-04-api-identity-rbac\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/identity/**\`
- \`apps/api/src/common/guards/**\`
- \`apps/api/src/common/interceptors/tenant-context.interceptor.ts\`

## Alcance Técnico
1. Verificación JWT (Supabase Auth / OIDC), registro de organizaciones (\`client\`, \`provider\`, \`landu_internal\`) y membresías con roles RBAC.
2. Decoradores \`@Roles(...)\` y \`TenantContextInterceptor\` que propaga \`organization_id\` a la sesión PostgreSQL para activar RLS.
3. Endpoints de consulta y actualización de estado KYB societario.

## Criterios de Aceptación (DoD)
- [ ] Tests de integración demostrando aislamiento multi-tenant (\`403\` al intentar leer recursos de otra organización)."

create_issue \
"[T-05] NestJS BriefingModule: AI Brief Builder, LLM Gateway ZDR UE y Cualificación Pain Score" \
"Wave 1: Core Vertical" \
"wave:1-core,status:blocked,track:api-briefing,model:reasoning-architect,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 1 (En paralelo con #4, #6 y #7)
- **Blocked by:** #2, #3
- **Unblocks:** #8 (T-08), #10 (T-10)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-05-api-briefing-llm-zdr\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/briefing/**\`
- \`apps/api/src/infrastructure/llm/**\`

## Alcance Técnico
1. Implementar \`LlmGatewayService\` multi-proveedor con garantía **Zero Data Retention (UE)** y sanitización previa de PII (\`sanitizeForBlindScoring\`).
2. Carga dinámica de reglas y preguntas desde \`vertical_packs\` (\`automation-ai-es\`).
3. Cálculo determinista del \`Pain Score (0-20)\`, inyección automática de cláusula de supuesto técnico Hito 1 si \`apiConfirmed === false\` y salida JSON validada con \`StandardizedBriefSchema\` + exportación Markdown anonimizada.

## Criterios de Aceptación (DoD)
- [ ] \`POST /briefs/:id/generate\` devuelve salida 100 % conforme a \`StandardizedBriefSchema\`.
- [ ] Test con mock verificando 0 fugas de email/teléfono/razón social en el prompt enviado al LLM."

create_issue \
"[T-06] NestJS SupplyModule: Onboarding Founding Partners, Capacidad y Matching pgvector" \
"Wave 1: Core Vertical" \
"wave:1-core,status:blocked,track:api-supply,model:fullstack-coding,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 1 (En paralelo con #4, #5 y #7)
- **Blocked by:** #2, #3
- **Unblocks:** #8 (T-08), #15 (T-15)
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-06-api-supply-matching\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/supply/**\`

## Alcance Técnico
1. Endpoints de alta y auditoría de *Founding Partners* (tamaño 6-30, % senior, tarifa base de paridad, seguro RC >= 300k EUR, nota de 2 referencias telefónicas).
2. Generación de embeddings en \`pgvector\` y motor de matching que selecciona 6-8 boutiques compatibles filtrando \`quarterly_capacity_slots > 0\` y detectando alerta *anti-burnout* (\`consecutive_losses >= 4\`).

## Criterios de Aceptación (DoD)
- [ ] \`POST /supply/match\` excluye boutiques sin capacidad o sin KYB/RC verificado y ordena por similitud + conectores ERP."

create_issue \
"[T-07] Next.js apps/web: Design System B2B, Landing Dual y Solicitud Founding Partner" \
"Wave 1: Core Vertical" \
"wave:1-core,status:blocked,track:web-ui,model:frontend-ui,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 1 (En paralelo con #4, #5 y #6)
- **Blocked by:** #1, #3
- **Unblocks:** #10 (T-10), #15 (T-15), #18 (T-18)
- **Modelo recomendado:** \`Frontend / UI\`
- **Rama sugerida:** \`feat/T-07-web-design-system-landing\`

## File Ownership (Escritura Exclusiva)
- \`apps/web/src/components/ui/**\`
- \`apps/web/src/app/(marketing)/**\`
- \`apps/web/src/lib/api-client.ts\`

## Alcance Técnico
1. Portar el sistema visual editorial B2B de \`prototypes/mvp1/styles.css\` a componentes reutilizables en Next.js.
2. Implementar la Landing Dual (\`Empresas\` / \`Boutiques Tech\`) + cliente HTTP tipado hacia \`apps/api\` + formulario de solicitud *Founding Partner* validado con \`@landu/contracts\`.

## Criterios de Aceptación (DoD)
- [ ] Responsive impecable (375px a 1440px), 0 errores TypeScript/ESLint y envío de formulario tipado."

create_issue \
"[T-08] NestJS ProposalsModule & CommsModule: Invitaciones, Plantilla Única y Q&A Anti-Fuga" \
"Wave 2: Matching & Top 3" \
"wave:2-top3,status:blocked,track:api-supply,model:fullstack-coding,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 2 (En paralelo con #10)
- **Blocked by:** #4, #5, #6
- **Unblocks:** #9 (T-09), #11 (T-11), #12 (T-12), #15 (T-15)
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-08-api-proposals-comms\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/proposals/**\`
- \`apps/api/src/modules/comms/**\`

## Alcance Técnico
1. Envío de invitaciones a los 6-8 proveedores preseleccionados (ventana de 5 días hábiles) y recepción de propuestas estructuradas en 9 bloques.
2. Tablón Q&A anónimo (respuestas del cliente visibles a todos los invitados por igualdad) + filtro DLP bloqueando emails, teléfonos y URLs antes de firma del MSA.

## Criterios de Aceptación (DoD)
- [ ] Un proveedor no invitado recibe \`403\`; mensajes con PII/contacto quedan sanitizados/bloqueados."

create_issue \
"[T-09] NestJS ScoringModule: Pipeline Híbrido Top 3, Trazabilidad Langfuse y Revisión HITL" \
"Wave 2: Matching & Top 3" \
"wave:2-top3,status:blocked,track:api-scoring,model:reasoning-architect,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 2 (Arranca al cerrarse #8)
- **Blocked by:** #3, #8
- **Unblocks:** #13 (T-13), #14 (T-14), #16 (T-16), #18 (T-18)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-09-api-scoring-top3-hitl\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/scoring/**\`

## Alcance Técnico
1. Orquestar \`evaluateProposal\` y \`selectTop3Proposals\` de \`@landu/core\` (KO-1..KO-4, paridad tarifaria, Bayesiano *Cold-Start*) junto al evaluador **Blind LLM Judge** (técnica 35 pts + claridad/riesgos 15 pts con citas literales) trazado en **Langfuse**.
2. Endpoint \`POST /scoring/:challengeId/override\` para revisión humana obligatoria (HITL) registrando \`human_override_delta\` y motivo.
3. Generación automática de informe de cuartil anonimizado para proveedores no seleccionados.

## Criterios de Aceptación (DoD)
- [ ] Test con 5 propuestas (1 KO, 1 inflada >12%, 3 válidas) verificando Top 3 exacto, registro de \`llm_eval_trace_id\` y generación de feedback."

create_issue \
"[T-10] Next.js: Interfaz Completa del AI Brief Builder y Protocolo Anti-Window-Shopping" \
"Wave 2: Matching & Top 3" \
"wave:2-top3,status:blocked,track:web-ui,model:frontend-ui,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 2 (En paralelo con #8 y #9)
- **Blocked by:** #5, #7
- **Unblocks:** #14 (T-14)
- **Modelo recomendado:** \`Frontend / UI\`
- **Rama sugerida:** \`feat/T-10-web-brief-builder\`

## File Ownership (Escritura Exclusiva)
- \`apps/web/src/app/(client)/brief-builder/**\`

## Alcance Técnico
1. Wizard interactivo de 4 bloques (12 preguntas) alimentado por \`VerticalPack\` desde \`apps/api\`.
2. Previsualización en vivo del pliego, indicador de \`Pain Score\`, descarga \`.md\` y activación con variante A (agenda) o B (depósito reembolsable 300 EUR).

## Criterios de Aceptación (DoD)
- [ ] Crea y persiste un reto real vía \`apps/api\` permitiendo guardar y reanudar borradores."

create_issue \
"[T-11] NestJS LedgerModule: Integración StripeConnectEscrowAdapter y Webhooks Idempotentes" \
"Wave 3: Escrow & Legal" \
"wave:3-escrow,status:blocked,track:api-ledger,model:reasoning-architect,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 3
- **Blocked by:** #2, #4, #8
- **Unblocks:** #12 (T-12), #13 (T-13), #14 (T-14), #15 (T-15), #16 (T-16), #17 (T-17), #18 (T-18)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-11-api-ledger-stripe-escrow\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/ledger/**\`

## Alcance Técnico
1. Inyección de \`ESCROW_ADAPTER\` con implementación productiva de \`StripeConnectEscrowAdapter\` (transferencias bancarias SEPA + cuentas conectadas).
2. Endpoint de webhooks con verificación criptográfica de firma e idempotencia estricta (\`idempotency_key\`) persistiendo asientos de partida doble (\`buildMilestoneFundingLedgerTx\` y \`buildMilestoneSettlementLedgerTx\`).
3. Máquina de estados de hitos protegida por \`assertValidMilestoneTransition\`.

## Criterios de Aceptación (DoD)
- [ ] Reenviar 3 veces el mismo webhook crea exactamente 1 asiento contable.
- [ ] Suma global de \`ledger_entries\` == \`0\` tras depósito 300 EUR + fondeo Hito 1 + split 90/10."

create_issue \
"[T-12] Motor de Workflows Duraderos (Trigger.dev / BullMQ): Silencio Positivo 5 Días y Deadlines" \
"Wave 3: Escrow & Legal" \
"wave:3-escrow,status:blocked,track:api-workflows,model:reasoning-architect,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 3 (En paralelo con #13 tras #11)
- **Blocked by:** #8, #11
- **Unblocks:** #16 (T-16)
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-12-durable-workflows\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/workflows/**\`

## Alcance Técnico
1. Workflow de cierre de ventana de propuestas (5 días hábiles) con alerta temprana a Ops el día 3 si hay < 4 propuestas válidas.
2. Workflow legal de **Silencio Positivo**: al pasar un hito a \`DELIVERED_REVIEW\`, enviar aviso a las 72 h y ejecutar \`AUTO_APPROVED_5D -> SETTLED_90_10\` al 5.º día hábil usando \`addBusinessDays\`, cancelable inmediatamente si se abre \`DISPUTE_72H\`.
3. Workflow de devolución automática en 24 h del depósito de 300 EUR si Landu no entrega >= 3 propuestas válidas.

## Criterios de Aceptación (DoD)
- [ ] Tests con reloj simulado probando cancelación por disputa y liquidación automática exacta al 5.º día hábil."

create_issue \
"[T-13] NestJS ContractsModule: Generación MSA/SOW PDF, Firma eIDAS y Facturación 10%" \
"Wave 3: Escrow & Legal" \
"wave:3-escrow,status:blocked,track:api-ledger,model:fullstack-coding,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 3 (En paralelo con #12 tras #11)
- **Blocked by:** #9, #11
- **Unblocks:** #14 (T-14)
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-13-api-contracts-eidas\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/contracts/**\`

## Alcance Técnico
1. Renderizado dinámico de PDF MSA + SOW bilateral (pliego aprobado + propuesta ganadora + 4 hitos 20/40/30/10) guardado en Object Storage cifrado UE.
2. Adaptador de firma electrónica eIDAS (Signaturit / Yousign) que al recibir firma bilateral activa el vIBAN SEPA del Hito 1.
3. Registro de factura inalterable de comisión 10% + IVA al proveedor preparado para VeriFactu.

## Criterios de Aceptación (DoD)
- [ ] Webhook de firma completada archiva PDF con hash SHA-256 y dispara creación de PayIn Hito 1."

create_issue \
"[T-14] Next.js: Portal Cliente (Comparador Top 3, Adjudicación, Escrow y Aprobación de Hitos)" \
"Wave 4: Portals & Ops" \
"wave:4-portals,status:blocked,track:web-ui,model:frontend-ui,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 4 (En paralelo con #15 y #16)
- **Blocked by:** #9, #10, #11, #13
- **Unblocks:** #19 (T-19)
- **Modelo recomendado:** \`Frontend / UI\`
- **Rama sugerida:** \`feat/T-14-web-client-portal\`

## File Ownership (Escritura Exclusiva)
- \`apps/web/src/app/(client)/challenges/**\`

## Alcance Técnico
1. Panel comparativo Top 3 con desglose visual de rúbrica 100 pts, veredicto IA y riesgo honesto a vigilar.
2. Flujo de adjudicación, firma SOW eIDAS, vista de instrucciones SEPA vIBAN, contador de 5 días hábiles para revisión de entregables, botón de aprobación y apertura de mediación 72 h.

## Criterios de Aceptación (DoD)
- [ ] Flujo completo UI desde revisión Top 3 hasta aprobación de Hito 1 con actualización de estado \`SETTLED_90_10\`."

create_issue \
"[T-15] Next.js: Portal Proveedor (Retos Compatibles, Propuesta <=35m, Feedback IA y Cobros)" \
"Wave 4: Portals & Ops" \
"wave:4-portals,status:blocked,track:web-ui,model:frontend-ui,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 4 (En paralelo con #14 y #16)
- **Blocked by:** #6, #7, #8, #11
- **Unblocks:** #19 (T-19)
- **Modelo recomendado:** \`Frontend / UI\`
- **Rama sugerida:** \`feat/T-15-web-provider-portal\`

## File Ownership (Escritura Exclusiva)
- \`apps/web/src/app/(provider)/**\`

## Alcance Técnico
1. Dashboard de retos invitados con cuenta atrás de 5 días y formulario estructurado de 9 bloques (aviso preventivo en vivo si la tarifa implícita supera +5% su tarifa base declarada).
2. Vista de *feedback* competitivo de cuartil cuando no entra en Top 3, subida de evidencias de hitos y resumen de cobros liquidados (90%).

## Criterios de Aceptación (DoD)
- [ ] Envío de propuesta validado con Zod y subida de entregable cambiando estado del hito a \`DELIVERED_REVIEW\`."

create_issue \
"[T-16] Next.js: Back-Office Operaciones y Mediación Landu (HITL, Disputas 72h y Horas Ops)" \
"Wave 4: Portals & Ops" \
"wave:4-portals,status:blocked,track:web-ui,model:fullstack-coding,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 4 (En paralelo con #14 y #15)
- **Blocked by:** #9, #11, #12
- **Unblocks:** #19 (T-19)
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-16-web-admin-mediation\`

## File Ownership (Escritura Exclusiva)
- \`apps/web/src/app/(admin)/**\`

## Alcance Técnico
1. Bandeja de aprobación de retos (\`Pain Score >= 13\`), panel de revisión y *override* HITL del Top 3 con motivo auditable.
2. Consola de resolución de disputas \`DISPUTE_72H\` (emitir \`PUNCH_LIST\`, aprobar o reembolso parcial) y registro de \`landu_hours_spent\` por proyecto (meta <= 7,5 h).

## Criterios de Aceptación (DoD)
- [ ] Acceso restringido exclusivamente a \`landu_admin\` / \`landu_mediator\`; resolución de disputa trazada en BD."

create_issue \
"[T-17] Implementación Productiva MangopayVibanEscrowAdapter y Feature Flag de Migración" \
"Wave 5: Scale & QA" \
"wave:5-scale,status:blocked,track:api-ledger,model:reasoning-architect,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 5 (Puede adelantarse en cuanto cierre #11)
- **Blocked by:** #11
- **Unblocks:** Escala V1 sin límite de 90 días de retención
- **Modelo recomendado:** \`Reasoning / Architect\`
- **Rama sugerida:** \`feat/T-17-mangopay-viban-adapter\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/ledger/adapters/mangopay.adapter.ts\`

## Alcance Técnico
1. Implementar la integración real contra Mangopay API (Legal User + KYB, Wallet Escrow, PayIn BankWire con vIBAN único y Transfer Split 90/10) respetando exactamente \`EscrowProviderAdapter\`.
2. Feature flag por organización para migrar de Stripe Connect a Mangopay sin tiempo de inactividad.

## Criterios de Aceptación (DoD)
- [ ] Contract test suite idéntica pasando contra Stripe Connect y Mangopay."

create_issue \
"[T-18] Data Moat Warehouse y 1.ª Calculadora Pública SSR de Benchmarking B2B" \
"Wave 5: Scale & QA" \
"wave:5-scale,status:blocked,track:web-ui,model:fullstack-coding,effort:M" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 5 (En paralelo con #17 y #19)
- **Blocked by:** #7, #9, #11
- **Unblocks:** Motor Inbound orgánico de bajo CAC
- **Modelo recomendado:** \`Full-Stack Coding\`
- **Rama sugerida:** \`feat/T-18-data-moat-benchmark-seo\`

## File Ownership (Escritura Exclusiva)
- \`apps/api/src/modules/analytics/**\`
- \`apps/web/src/app/(marketing)/calculadora-precios/**\`

## Alcance Técnico
1. Vistas SQL anonimizadas calculando *Execution Reliability Score (ERS)* y precios reales agregados por tipo de ERP/automatización.
2. Calculadora pública SSR SEO en Next.js con CTA directo hacia el *AI Brief Builder*.

## Criterios de Aceptación (DoD)
- [ ] Endpoint público devuelve únicamente agregados anonimizados (mínimo k-anonimato) y página SSR con meta tags dinámicos."

create_issue \
"[T-19] Suite E2E Playwright, Auditoría de Seguridad RLS/ZDR y Despliegue Producción UE" \
"Wave 5: Scale & QA" \
"wave:5-scale,status:blocked,track:qa-security,model:qa-audit,effort:L" \
"## Contexto y Coordinación Multi-Modelo
- **Wave:** Wave 5 (Certificación final V1)
- **Blocked by:** #14, #15, #16
- **Unblocks:** Lanzamiento V1 Producción UE
- **Modelo recomendado:** \`QA / Audit\`
- **Rama sugerida:** \`feat/T-19-e2e-security-prod\`

## File Ownership (Escritura Exclusiva)
- \`e2e/**\`
- \`infra/**\`

## Alcance Técnico
1. Suite Playwright E2E completa: Registro cliente -> AI Brief -> Invitación 4 proveedores -> Propuestas -> Top 3 HITL -> Firma SOW -> Fondeo Hito 1 (-300 EUR depósito) -> Entrega y Silencio Positivo 5d -> Split 90/10 en Ledger.
2. Tests de aislamiento RLS multi-tenant (intentos de acceso cruzado), auditoría de residencia UE/ZDR y manifiestos de despliegue producción UE.

## Criterios de Aceptación (DoD)
- [ ] 100 % de tests E2E y seguridad RLS en verde en CI; *smoke test* validado en producción UE."

echo "==> Done! All Labels, 6 Milestones, and 19 linked Issues created in ${REPO}."
