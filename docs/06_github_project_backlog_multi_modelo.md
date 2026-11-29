# GitHub Project & Backlog Multi-Modelo — Landu (`Next.js + NestJS + packages/core`)

> [!IMPORTANT]
> **Diseño para Coordinación Multi-Agente / Multi-Modelo:** Este backlog está estructurado como un **Grafo Acíclico Dirigido (DAG) en 6 Olas (*Waves 0 a 5*)**. Cada tarea incluye: (1) dependencias estrictas (`Blocked by`), (2) **carpetas exclusivas de escritura (`File Ownership`)** para que distintos modelos trabajen en paralelo sin conflictos de *merge*, (3) **perfil de modelo recomendado** y (4) **criterios de aceptación verificables por CI**.

---

## 1. Configuración del Tablero GitHub Project (Campos y Flujo)

Configurar el **GitHub Project** (`Landu Platform — Multi-Agent Board`) con estas 6 columnas y campos personalizados:

| Campo del Proyecto | Tipo | Valores Exactos | Uso para Coordinación entre Modelos |
| :--- | :--- | :--- | :--- |
| **Status** | Single Select | `Blocked` · `Ready` · `In Progress` · `In Review` · `Done` | Un modelo **solo puede tomar issues en estado `Ready`** (todas sus `Blocked by` en `Done`). |
| **Wave** | Single Select | `Wave 0: Foundation` · `Wave 1: Core Vertical` · `Wave 2: Matching & Top 3` · `Wave 3: Escrow & Legal` · `Wave 4: Portals` · `Wave 5: Scale & QA` | Define la secuencia global de desbloqueo. |
| **Track (Dominio)** | Single Select | `infra-core` · `api-identity` · `api-briefing` · `api-supply` · `api-scoring` · `api-ledger` · `api-workflows` · `web-ui` · `qa-security` | Evita que dos agentes editen el mismo módulo simultáneamente. |
| **Model Tier** | Single Select | `Reasoning / Architect` · `Full-Stack Coding` · `Frontend / UI` · `QA / Audit` | Asigna el modelo óptimo según criticidad (ej. Ledger/RLS → modelo de alto razonamiento). |
| **Effort** | Single Select | `S (2–4h)` · `M (1d)` · `L (2–3d)` | Estima tamaño atómico por PR (ninguna tarea supera 1 PR revisable). |
| **Depends On** | Text | Ej. `T-02, T-03` | Referencia directa a issues bloqueantes (`Blocked by #...`). |

---

## 2. Grafo de Dependencias y Paralelismo (DAG de Olas)

```mermaid
flowchart TD
    subgraph W0["Wave 0 · Fundación (Secuencial)"]
        T01["T-01 Monorepo + CI"]
        T02["T-02 DB Drizzle + RLS + Ledger SQL"]
        T03["T-03 packages/contracts + packages/core"]
        T01 --> T02
        T01 --> T03
    end

    subgraph W1["Wave 1 · Core Paralelo (4 Agentes a la vez)"]
        T04["T-04 API Identity + RBAC + KYB"]
        T05["T-05 API Briefing + LLM ZDR"]
        T06["T-06 API Supply + pgvector Matching"]
        T07["T-07 Web Design System + Landing Dual"]
    end

    T02 & T03 --> T04 & T05 & T06
    T01 & T03 --> T07

    subgraph W2["Wave 2 · Propuestas y Top 3 (3 Agentes a la vez)"]
        T08["T-08 API Proposals + Q&A Anti-Fuga"]
        T09["T-09 API Hybrid Top 3 + Langfuse HITL"]
        T10["T-10 Web AI Brief Builder Interactivo"]
    end

    T04 & T05 & T06 --> T08
    T03 & T08 --> T09
    T05 & T07 --> T10

    subgraph W3["Wave 3 · Escrow, Workflows y Legal (3 Agentes a la vez)"]
        T11["T-11 API Ledger + Stripe Connect SEPA"]
        T12["T-12 Workflows Silencio Positivo 5d"]
        T13["T-13 API Contratos MSA/SOW + Firma eIDAS"]
    end

    T02 & T04 & T08 --> T11
    T08 & T11 --> T12
    T09 & T11 --> T13

    subgraph W4["Wave 4 · Portales y Mediación (3 Agentes a la vez)"]
        T14["T-14 Web Portal Cliente (Top 3 + Hitos)"]
        T15["T-15 Web Portal Proveedor (Pujas + Cobros)"]
        T16["T-16 Web Back-Office Mediación y HITL"]
    end

    T09 & T10 & T11 & T13 --> T14
    T06 & T07 & T08 & T11 --> T15
    T09 & T11 & T12 --> T16

    subgraph W5["Wave 5 · Escala V1 y QA (3 Agentes a la vez)"]
        T17["T-17 Adaptador Mangopay vIBAN"]
        T18["T-18 Data Moat + Calculadora SEO SSR"]
        T19["T-19 E2E Playwright + Auditoría RLS/ZDR"]
    end

    T11 --> T17
    T07 & T09 & T11 --> T18
    T14 & T15 & T16 --> T19
```

---

## 3. Especificación Detallada de las 19 Tareas (Listas para Crear como GitHub Issues)

---

### Wave 0 — Fundación Bloqueante (Arrancar aquí)

#### `T-01` — Inicializar Monorepo `pnpm + Turborepo` (`apps/web`, `apps/api`, `packages/*`) y Pipeline CI
* **Wave:** Wave 0 | **Track:** `infra-core` | **Model Tier:** `Full-Stack Coding` | **Effort:** `S`
* **Depende de:** Ninguna *(Desbloquea: `T-02`, `T-03`, `T-07`)*
* **File Ownership:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.github/workflows/ci.yml`, esqueletos vacíos de `apps/web` (Next.js App Router) y `apps/api` (NestJS + Fastify).
* **Alcance detallado:**
  * Configurar `pnpm` workspaces y `turbo.json` con tareas cacheadas `build`, `typecheck`, `lint`, `test`.
  * Bootstrap de `apps/api` con NestJS usando `@nestjs/platform-fastify`, `nestjs-zod`, configuración tipada de variables de entorno y endpoint `/health`.
  * Bootstrap de `apps/web` con Next.js (App Router, TypeScript estricto) sin lógica de negocio ni acceso directo a BD.
  * Workflow `.github/workflows/ci.yml` que ejecute `pnpm typecheck && pnpm lint && pnpm test` en cada PR.
* **Criterios de aceptación:** `pnpm install && pnpm turbo typecheck test build` pasa en verde localmente y en GitHub Actions; `GET /health` devuelve `200 OK`.

#### `T-02` — Paquete `packages/db`: Migración PostgreSQL/Supabase EU, RLS Multi-Tenant, `pgvector` y *Ledger* Partida Doble
* **Wave:** Wave 0 | **Track:** `infra-core` | **Model Tier:** `Reasoning / Architect` | **Effort:** `M`
* **Depende de:** `T-01` *(Esperar a `T-01`)* | *(Desbloquea: `T-04`, `T-05`, `T-06`, `T-11`)*
* **File Ownership:** `packages/db/**`, `supabase/migrations/**`, `docker-compose.yml` (Postgres 16 + pgvector local).
* **Alcance detallado:**
  * Migrar e integrar el esquema de [0001_landu_core_and_ledger.sql](file:///home/antigravity/landu/platform/supabase/migrations/0001_landu_core_and_ledger.sql) con Drizzle ORM (`schema.ts` + cliente tipado + migraciones).
  * Incluir *constraint trigger* diferido `verify_ledger_transaction_balanced` que prohíba confirmar asientos cuya suma ≠ `0`.
  * Configurar políticas RLS para `challenges`, `proposals` y `milestones`, y script `seed.ts` que inserte cuentas contables base y el `VerticalPack` inicial (`automation-ai-es`).
* **Criterios de aceptación:** `docker compose up -d db`, migraciones aplicadas sin error, seed idempotente y test de integración demostrando que un asiento desbalanceado lanza error SQL en `COMMIT`.

#### `T-03` — Paquetes `packages/contracts` y `packages/core`: Reglas Puras de Dominio y Contratos Zod
* **Wave:** Wave 0 | **Track:** `infra-core` | **Model Tier:** `Reasoning / Architect` | **Effort:** `S`
* **Depende de:** `T-01` *(Puede ejecutarse en PARALELO con `T-02`)* | *(Desbloquea: `T-04`, `T-05`, `T-06`, `T-07`, `T-09`)*
* **File Ownership:** `packages/contracts/**`, `packages/core/**`.
* **Alcance detallado:**
  * Integrar en el monorepo los módulos ya validados (`vertical-pack.schema.ts`, `automation-ai-es.pack.ts`, `top3-engine.ts`, `milestone-state-machine.ts`, `escrow-adapter.ts`).
  * Exportar DTOs Zod compartidos para `Brief`, `ProviderOnboarding`, `ProposalSubmission`, `Top3Comparison` y `MilestoneAction` para reutilización exacta entre NestJS y Next.js.
* **Criterios de aceptación:** `packages/core` mantiene 0 dependencias de NestJS/Next.js; 100 % de tests unitarios de dominio en verde.

---

### Wave 1 — Núcleo Backend y Shell Frontend (4 pistas 100 % paralelas)

#### `T-04` — NestJS `IdentityModule`: Autenticación, Organizaciones Multi-Tenant, RBAC y KYB Base
* **Wave:** Wave 1 | **Track:** `api-identity` | **Model Tier:** `Reasoning / Architect` | **Effort:** `M`
* **Depende de:** `T-02`, `T-03` *(Esperar a Wave 0)* | *(Desbloquea: `T-08`, `T-11`)*
* **File Ownership:** `apps/api/src/modules/identity/**`, `apps/api/src/common/guards/**`.
* **Alcance detallado:**
  * Verificación JWT (compatible Supabase Auth / OIDC), creación de `organizations` (`client`, `provider`, `landu_internal`) y gestión de `memberships`.
  * Decoradores `@Roles(...)` y `TenantContextInterceptor` que inyecta `organization_id` y propaga el contexto de sesión a PostgreSQL para activar RLS.
  * Endpoints de estado KYB societario para proveedores.
* **Criterios de aceptación:** Tests de integración verificando que un `provider_owner` recibe `403` al intentar consultar retos o propuestas de otra organización.

#### `T-05` — NestJS `BriefingModule`: *AI Brief Builder*, *LLM Gateway ZDR* y Cualificación *Pain Score*
* **Wave:** Wave 1 | **Track:** `api-briefing` | **Model Tier:** `Reasoning / Architect` | **Effort:** `L`
* **Depende de:** `T-02`, `T-03` *(En paralelo con `T-04`, `T-06`, `T-07`)* | *(Desbloquea: `T-08`, `T-10`)*
* **File Ownership:** `apps/api/src/modules/briefing/**`, `apps/api/src/infrastructure/llm/**`.
* **Alcance detallado:**
  * Servicio `LlmGatewayService` multi-proveedor con política **Zero Data Retention (UE)**, sanitización previa de PII y salidas estructuradas validadas con `StandardizedBriefSchema` (Zod).
  * Carga dinámica de preguntas y reglas desde `vertical_packs` en BD.
  * Cálculo determinista del `Pain Score (0–20)`, detección de supuesto técnico Hito 1 si `apiConfirmed === false`, cálculo de benchmark orientativo y exportación Markdown/PDF anonimizada.
* **Criterios de aceptación:** Dado un borrador de entrevista, `POST /briefs/:id/generate` devuelve un JSON 100 % conforme a `StandardizedBriefSchema` con 4 hitos que suman 100 % y cero PII filtrada al proveedor LLM (verificado en test con mock).

#### `T-06` — NestJS `SupplyModule`: Onboarding *Founding Partners*, Capacidad y Matching `pgvector`
* **Wave:** Wave 1 | **Track:** `api-supply` | **Model Tier:** `Full-Stack Coding` | **Effort:** `M`
* **Depende de:** `T-02`, `T-03` *(En paralelo con `T-04`, `T-05`, `T-07`)* | *(Desbloquea: `T-08`, `T-15`)*
* **File Ownership:** `apps/api/src/modules/supply/**`.
* **Alcance detallado:**
  * Endpoints de solicitud y auditoría de *Founding Partners* (validación equipo 6–30, % senior, tarifa base declarada de paridad, seguro RC ≥ 300k €, verificación telefónica de 2 referencias).
  * Generación de *embeddings* de capacidades/casos de éxito en `pgvector` y algoritmo de selección de los 6–8 proveedores más aptos respetando `quarterly_capacity_slots > 0` y priorizando proveedores con alerta *anti-burnout* (`consecutive_losses >= 4`).
* **Criterios de aceptación:** `POST /supply/match` devuelve únicamente boutiques verificadas con capacidad disponible ordenadas por afinidad técnica + conectores ERP.

#### `T-07` — Next.js `apps/web`: Design System B2B, Landing Dual y Solicitud *Founding Partner*
* **Wave:** Wave 1 | **Track:** `web-ui` | **Model Tier:** `Frontend / UI` | **Effort:** `M`
* **Depende de:** `T-01`, `T-03` *(En paralelo con `T-04`, `T-05`, `T-06`)* | *(Desbloquea: `T-10`, `T-15`, `T-18`)*
* **File Ownership:** `apps/web/src/components/ui/**`, `apps/web/src/app/(marketing)/**`, `apps/web/src/lib/api-client.ts`.
* **Alcance detallado:**
  * Portar la estética editorial industrial-suiza del prototipo MVP 1 ([styles.css](file:///home/antigravity/landu/mvp/styles.css)) a componentes reutilizables accesibles en Next.js.
  * Landing Dual (`Empresas` / `Boutiques Tech`), cliente HTTP tipado hacia `apps/api` y formulario real de solicitud *Founding Partner* conectado a `SupplyModule`.
* **Criterios de aceptación:** Lighthouse Performance/SEO ≥ 95 en landing, diseño responsive verificado en móvil (375px) y desktop (1440px), y envío real validado con Zod.

---

### Wave 2 — Propuestas Estandarizadas, Motor Top 3 y Brief Interactivo (3 pistas paralelas)

#### `T-08` — NestJS `ProposalsModule` & `CommsModule`: Invitaciones, Plantilla Única y Tablón Q&A Anti-Fuga
* **Wave:** Wave 2 | **Track:** `api-supply` | **Model Tier:** `Full-Stack Coding` | **Effort:** `M`
* **Depende de:** `T-04`, `T-05`, `T-06` *(Esperar a Wave 1 backend)* | *(Desbloquea: `T-09`, `T-11`, `T-12`, `T-15`)*
* **File Ownership:** `apps/api/src/modules/proposals/**`, `apps/api/src/modules/comms/**`.
* **Alcance detallado:**
  * Envío de invitaciones a los 6–8 proveedores elegidos con ventana de 5 días hábiles; recepción de propuestas en los 9 bloques estructurados.
  * Tablón Q&A anónimo (respuesta del cliente difundida a todos los invitados) + filtro DLP que bloquea emails, teléfonos o URLs antes de la firma del MSA.
* **Criterios de aceptación:** Un proveedor no invitado recibe `403`; los mensajes con emails/teléfonos en Q&A quedan bloqueados/sanitizados automáticamente.

#### `T-09` — NestJS `ScoringModule`: Pipeline Híbrido "Top 3", Trazabilidad Langfuse y Revisión HITL
* **Wave:** Wave 2 | **Track:** `api-scoring` | **Model Tier:** `Reasoning / Architect` | **Effort:** `L`
* **Depende de:** `T-03`, `T-08` *(Esperar a `T-08`)* | *(Desbloquea: `T-13`, `T-14`, `T-16`, `T-18`)*
* **File Ownership:** `apps/api/src/modules/scoring/**`.
* **Alcance detallado:**
  * Orquestar el motor determinista de `packages/core` (KO-1..KO-4, paridad tarifaria, Bayesiano *Cold-Start*) junto al evaluador **Blind LLM Judge** (técnica 35 pts + claridad/riesgos 15 pts con citas literales) registrado en **Langfuse**.
  * Endpoint de revisión *Human-in-the-Loop* (`POST /scoring/:challengeId/override`) que guarda `human_override_delta` y motivo obligatorio antes de publicar el Top 3 al cliente.
  * Generación automática de *feedback* de cuartil anonimizado para proveedores no seleccionados.
* **Criterios de aceptación:** Con 5 propuestas de prueba (1 KO, 1 inflada >12 %, 3 válidas), el servicio genera el Top 3 ordenado, guarda el `llm_eval_trace_id` y emite feedback a las descartadas.

#### `T-10` — Next.js: Interfaz Completa del *AI Brief Builder* y Protocolo Anti-*Window-Shopping*
* **Wave:** Wave 2 | **Track:** `web-ui` | **Model Tier:** `Frontend / UI` | **Effort:** `M`
* **Depende de:** `T-05`, `T-07` *(En paralelo con `T-08` y `T-09`)* | *(Desbloquea: `T-14`)*
* **File Ownership:** `apps/web/src/app/(client)/brief-builder/**`.
* **Alcance detallado:**
  * Wizard interactivo de 4 bloques alimentado dinámicamente por el `VerticalPack` de la API, previsualización en vivo del pliego, exportación Markdown y paso final de activación (Test A/B: Compromiso de Agenda vs. Depósito Reembolsable de 300 €).
* **Criterios de aceptación:** Flujo completo creando un reto real en PostgreSQL vía `apps/api`, manejando estados de carga/error y permitiendo reanudar borradores guardados.

---

### Wave 3 — Núcleo Financiero *Escrow*, *Workflows* Duraderos y Contratos (3 pistas paralelas)

#### `T-11` — NestJS `LedgerModule`: Integración Real `StripeConnectEscrowAdapter` y Webhooks Idempotentes
* **Wave:** Wave 3 | **Track:** `api-ledger` | **Model Tier:** `Reasoning / Architect` | **Effort:** `L`
* **Depende de:** `T-02`, `T-04`, `T-08` | *(Desbloquea: `T-12`, `T-13`, `T-14`, `T-15`, `T-16`, `T-17`, `T-18`)*
* **File Ownership:** `apps/api/src/modules/ledger/**`.
* **Alcance detallado:**
  * Inyección de `ESCROW_ADAPTER` usando `StripeConnectEscrowAdapter` (con cuentas conectadas + transferencias bancarias SEPA).
  * Endpoint de webhooks con verificación criptográfica de firma y tabla de idempotencia (`idempotency_key`) escribiendo asientos de partida doble en `ledger_transactions` / `ledger_entries` para: (1) depósito 300 €, (2) fondeo Hito 1–4 y (3) liquidación 90/10.
  * Transiciones de estado de hitos protegidas por `assertValidMilestoneTransition`.
* **Criterios de aceptación:** Repetir el mismo webhook 3 veces produce exactamente 1 transacción en el *Ledger*; suma global de `ledger_entries` = `0` tras fondeo + split 90/10.

#### `T-12` — Motor de *Workflows* Duraderos (`Trigger.dev` / `BullMQ`): Silencio Positivo 5 Días y *Deadlines*
* **Wave:** Wave 3 | **Track:** `api-workflows` | **Model Tier:** `Reasoning / Architect` | **Effort:** `M`
* **Depende de:** `T-08`, `T-11` *(Esperar a `T-11`)* | *(Desbloquea: `T-16`)*
* **File Ownership:** `apps/api/src/modules/workflows/**`.
* **Alcance detallado:**
  * *Workflow 1:* Cierre automático de ventana de propuestas a los 5 días hábiles + alerta a Ops si `propuestas_validas < 4` en el día 3.
  * *Workflow 2 (Crítico Legal):* Al pasar un hito a `DELIVERED_REVIEW`, programar recordatorio a las 72 h y ejecución automática de `AUTO_APPROVED_5D -> SETTLED_90_10` al cumplirse 5 días hábiles usando `addBusinessDays`, cancelable instantáneamente si el cliente abre `DISPUTE_72H`.
  * *Workflow 3:* Devolución automática en 24 h del depósito de 300 € si Landu no entrega ≥ 3 propuestas válidas en rango.
* **Criterios de aceptación:** Tests con reloj simulado verificando cancelación del temporizador ante disputa y liquidación automática exacta al 5.º día hábil sin acción del cliente.

#### `T-13` — NestJS `ContractsModule`: Generación Dinámica MSA/SOW, Firma eIDAS y Facturación 10 %
* **Wave:** Wave 3 | **Track:** `api-ledger` | **Model Tier:** `Full-Stack Coding` | **Effort:** `M`
* **Depende de:** `T-09`, `T-11` *(En paralelo con `T-12`)* | *(Desbloquea: `T-14`)*
* **File Ownership:** `apps/api/src/modules/contracts/**`.
* **Alcance detallado:**
  * Motor de renderizado PDF del MSA + SOW bilateral combinando pliego aprobado, propuesta ganadora y calendario `20/40/30/10`.
  * Adaptador de firma electrónica eIDAS (Signaturit / Yousign) que, al recibir webhook de firma bilateral, habilita automáticamente el vIBAN SEPA del Hito 1.
  * Generación de registro de factura de comisión del 10 % + IVA al proveedor (estructura lista para VeriFactu).
* **Criterios de aceptación:** Flujo completo con sandbox/mock de firma eIDAS generando PDF inmutable en S3/R2 y disparando creación del pago Hito 1.

---

### Wave 4 — Portales de Transacción y Consola de Mediación (3 pistas paralelas)

#### `T-14` — Next.js: Portal Cliente (Comparador Top 3, Adjudicación, *Escrow* y Aprobación de Hitos)
* **Wave:** Wave 4 | **Track:** `web-ui` | **Model Tier:** `Frontend / UI` | **Effort:** `L`
* **Depende de:** `T-09`, `T-10`, `T-11`, `T-13` | *(Desbloquea: `T-19`)*
* **File Ownership:** `apps/web/src/app/(client)/challenges/**`.
* **Alcance detallado:**
  * Panel comparativo homogéneo de los 3 finalistas con barras de rúbrica 100 pts, veredicto IA y riesgo a vigilar.
  * Flujo de selección, firma SOW, instrucciones SEPA vIBAN para fondeo, cuenta atrás visible del plazo de revisión de 5 días hábiles, aprobación de hito y apertura de mediación 72 h con evidencias.
* **Criterios de aceptación:** Un cliente completa en interfaz la adjudicación y aprueba Hito 1 reflejando el estado `SETTLED_90_10` en tiempo real.

#### `T-15` — Next.js: Portal Proveedor (Retos Compatibles, Propuesta ≤ 35 min, *Feedback* IA y Cobros)
* **Wave:** Wave 4 | **Track:** `web-ui` | **Model Tier:** `Frontend / UI` | **Effort:** `L`
* **Depende de:** `T-06`, `T-07`, `T-08`, `T-11` *(En paralelo con `T-14` y `T-16`)* | *(Desbloquea: `T-19`)*
* **File Ownership:** `apps/web/src/app/(provider)/**`.
* **Alcance detallado:**
  * Dashboard de retos invitados con reloj de cierre, formulario estructurado de los 9 bloques (con aviso preventivo en vivo si la tarifa implícita supera +5 % su tarifa declarada), panel de *feedback* competitivo para no ganadores, subida de entregables de hitos y saldo cobrado (90 %).
* **Criterios de aceptación:** Envío completo de propuesta validado por Zod con cálculo instantáneo de tarifa implícita y subida de evidencia de hito en S3/R2.

#### `T-16` — Next.js: Back-Office Operaciones y Mediación Landu (HITL, Disputas 72h y Control de Horas)
* **Wave:** Wave 4 | **Track:** `web-ui` | **Model Tier:** `Full-Stack Coding` | **Effort:** `M`
* **Depende de:** `T-09`, `T-11`, `T-12` *(En paralelo con `T-14` y `T-15`)* | *(Desbloquea: `T-19`)*
* **File Ownership:** `apps/web/src/app/(admin)/**`.
* **Alcance detallado:**
  * Bandeja de revisión de retos entrantes (`Pain Score`), aprobación/ajuste HITL del Top 3 con log de *delta*, resolución de disputas 72 h (emitir *punch-list* o reembolso parcial) y contador real de `landu_hours_spent` por proyecto para la Contabilidad de la Innovación (meta ≤ 7,5 h).
* **Criterios de aceptación:** Solo accesible para roles `landu_admin` / `landu_mediator`; permite resolver una disputa `DISPUTE_72H -> PUNCH_LIST` o `APPROVED`.

---

### Wave 5 — Escala V1, *Data Moat* y Certificación E2E (3 pistas paralelas)

#### `T-17` — Implementación Productiva `MangopayVibanEscrowAdapter` y *Feature Flag* de Migración
* **Wave:** Wave 5 | **Track:** `api-ledger` | **Model Tier:** `Reasoning / Architect` | **Effort:** `M`
* **Depende de:** `T-11` *(Puede adelantarse en cuanto `T-11` esté en `Done`)*
* **File Ownership:** `apps/api/src/modules/ledger/adapters/mangopay.adapter.ts`.
* **Alcance detallado:**
  * Implementar la integración real con API Mangopay (creación de Legal User + KYB, Wallet Escrow, PayIn BankWire con vIBAN único y Transfer Split 90/10) respetando exactamente la interfaz `EscrowProviderAdapter`.
* **Criterios de aceptación:** Suite de pruebas de contrato ejecutada de forma idéntica contra `StripeConnectEscrowAdapter` y `MangopayVibanEscrowAdapter` en verde.

#### `T-18` — *Data Moat Warehouse* y 1.ª Calculadora Pública SSR de *Benchmarking* B2B
* **Wave:** Wave 5 | **Track:** `web-ui` | **Model Tier:** `Full-Stack Coding` | **Effort:** `M`
* **Depende de:** `T-07`, `T-09`, `T-11` *(En paralelo con `T-17` y `T-19`)*
* **File Ownership:** `apps/api/src/modules/analytics/**`, `apps/web/src/app/(marketing)/calculadora-precios/**`.
* **Alcance detallado:**
  * Vistas SQL anonimizadas calculando *Execution Reliability Score (ERS)* por proveedor y rangos reales de precios/plazos por tipo de ERP y proceso.
  * Página pública SSR SEO-optimizada que estima presupuestos reales de automatización/IA en España y convierte tráfico orgánico directamente hacia el *AI Brief Builder*.
* **Criterios de aceptación:** Ningún dato de cliente/proveedor individual queda expuesto en la API pública; página indexable con meta tags dinámicos.

#### `T-19` — Suite E2E Playwright, Auditoría de Seguridad RLS/ZDR y Despliegue Producción UE
* **Wave:** Wave 5 | **Track:** `qa-security` | **Model Tier:** `QA / Audit` | **Effort:** `L`
* **Depende de:** `T-14`, `T-15`, `T-16` *(Cierre de V1)*
* **File Ownership:** `e2e/**`, `infra/**`.
* **Alcance detallado:**
  * Test E2E completo de extremo a extremo: Registro cliente → AI Brief → Invitación 4 proveedores → Envío propuestas → Ranking Top 3 HITL → Adjudicación y firma SOW → Fondeo Hito 1 (con descuento 300 €) → Entrega y Silencio Positivo 5d → Split 90/10 en Ledger.
  * Pruebas automatizadas de pentesting básico de RLS (intentos cruzados entre tenants), verificación de residencia de datos UE y despliegue en producción (Vercel EU + Fly.io/Railway/AWS Frankfurt + Supabase EU).
* **Criterios de aceptación:** 100 % de tests E2E y RLS en verde en CI; *smoke test* superado en producción UE.

---

## 4. Protocolo Operativo para Repartir Tareas entre Modelos sin Conflictos

1. **Regla de Entrada:** Antes de empezar, cada modelo lee la Issue, verifica que todas sus `Blocked by` estén cerradas (`Done`) y crea una rama `feat/T-XX-slug`.
2. **Respeto Estricto de `File Ownership`:** Un modelo nunca modifica archivos fuera de las rutas listadas en su Issue. Si detecta que necesita un nuevo campo en `packages/contracts`, abre un PR mínimo atómico o actualiza el contrato antes de seguir.
3. **Definición de Terminado (*DoD*):** Ninguna Issue pasa a `In Review` sin ejecutar y pegar el resultado limpio de `pnpm turbo typecheck lint test`.
4. **Handoff Automático:** Al fusionarse el PR en `main`, la Issue pasa a `Done` y el CTO (o un agente coordinador) mueve a `Ready` todas las Issues de la siguiente Wave cuyas dependencias ya estén 100 % satisfechas.
