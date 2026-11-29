# Arquitectura Técnica Escalable — Landu

> [!IMPORTANT]
> **Principio Arquitectónico Rector:** Construir un **Monolito Modular con Fronteras de Dominio Estrictas + Workflows Duraderos + Libro Mayor Financiero Inmutable**. Esta arquitectura evita el suicidio operativo de lanzar microservicios prematuros en el Año 1, pero garantiza que Landu pueda escalar de **10 a >1.000 proyectos anuales, múltiples verticales y varios países europeos sin reescribir el núcleo**.

---

## 1. Estrategia Evolutiva en 3 Horizontes (Cero Reescritura, Cero Sobre-Ingeniería)

| Horizonte | Volumen Anual | Topología del Sistema | Objetivo Técnico Dominante | Coste Infra Estimado |
| :--- | :--- | :--- | :--- | :-: |
| **H1 · Tracción MVP (Meses 1–3)** | 10–35 proyectos | Web estática + Supabase (Postgres/Auth) + n8n + Prompts estructurados + Stripe Connect | Velocidad extrema de iteración y captura estructurada de datos reales desde el Proyecto #1. | **80 € – 180 €/mes** |
| **H2 · Plataforma V1 España (Meses 4–14)** | 40–200 proyectos | **Monolito Modular TypeScript** (Next.js + API modular) + PostgreSQL/pgvector + **Trigger.dev / BullMQ** + Mangopay vIBAN + Langfuse | Automatizar el 65 % del tiempo operativo (bajar de 20 h a ≤ 7,5 h/proyecto) y blindar trazabilidad financiera. | **450 € – 950 €/mes** |
| **H3 · Escala Multi-Vertical UE (Meses 15–36)** | 200–1.000+ proyectos | Extracción selectiva de solo 2 servicios independientes (**Motor IA/Benchmarking en Python** y **Core Financiero/Ledger**) + Réplicas de lectura + Multi-región UE | Alta disponibilidad en cobros, multi-divisa/IVA UE, SSO Enterprise y explotación masiva del *Data Moat*. | **1.600 € – 3.500 €/mes** |

---

## 2. Arquitectura Sistémica de Alto Nivel

```mermaid
flowchart TD
    subgraph Clientes["Capa de Experiencia (Edge / Next.js)"]
        PC["Portal Empresa Cliente"]
        PP["Portal Proveedor Verificado"]
        BO["Back-Office Ops y Mediación Landu"]
    end

    subgraph Core["Núcleo Monolito Modular (Fronteras de Dominio Estrictas)"]
        D1["1. Identidad, Empresas y KYB (RBAC + RLS)"]
        D2["2. AI Brief Builder y Vertical Packs"]
        D3["3. Matching de Oferta y Capacidad"]
        D4["4. Motor Híbrido Top 3 (Reglas + LLM)"]
        D5["5. Proxy Comunicación Anti-Fuga"]
        D6["6. Motor de Hitos y Ledger Doble Partida"]
    end

    subgraph Async["Orquestación Duradera y Eventos"]
        WF["Workflows Duraderos (Deadlines, Silencio Positivo 5d, Webhooks)"]
    end

    subgraph Data["Capa de Datos (100% UE - Frankfurt/Madrid)"]
        PG[("PostgreSQL Principal + pgvector + RLS")]
        S3[("Object Storage Cifrado (SOWs, Evidencias, Actas)")]
        DW[("Data Moat Analítico (Benchmarks, Desviaciones, ERS)")]
    end

    subgraph Ext["Servicios Externos Regulados e IA"]
        ESC["Escrow EMI Regulada (Stripe Connect -> Mangopay vIBAN)"]
        SIG["Firma Electrónica eIDAS (Signaturit / DocuSign)"]
        LLM["Gateway LLM UE Zero-Data-Retention (Azure / Bedrock / Anthropic)"]
        MAIL["Relay Email Enmascarado (Postmark / Resend)"]
    end

    PC & PP & BO --> Core
    Core <--> WF
    Core --> PG
    Core --> S3
    PG -.->|"ETL Anonimizado"| DW
    D2 & D4 --> LLM
    D5 --> MAIL
    D6 <-->|"Webhooks Idempotentes"| ESC
    D6 --> SIG
```

---

## 3. Los 6 Dominios Acotados (*Bounded Contexts*) del Núcleo

Diseñar el código interno dividido en **6 módulos estrictamente aislados** (cada uno dueño de sus tablas, contratos de entrada/salida y eventos de dominio) permite que el equipo trabaje en paralelo hoy y extraiga cualquier módulo a un servicio propio mañana en cuestión de días:

### Dominio 1: Identidad Multi-Tenant, KYB y Seguridad (*Zero-Trust B2B*)
* **Aislamiento nativo en base de datos:** Uso de *Row Level Security (RLS)* en PostgreSQL vinculado a `organization_id` y `role`. Es físicamente imposible que un proveedor consulte propuestas de otro competidor o el nombre real de un cliente antes de ser seleccionado finalista.
* **Preparado para Enterprise (Año 2+):** Separación entre `organization` (la empresa), `workspace/department` (unidades de negocio o filiales) y `membership` (roles: `buyer_admin`, `buyer_approver`, `finance_viewer`, `provider_owner`, `landu_mediator`), listo para activar SSO (SAML 2.0 / OIDC) sin cambiar el esquema.

### Dominio 2: *AI Brief Builder* y Arquitectura Multi-Vertical (*Vertical Packs*)
> [!TIP]
> **Clave de escalabilidad de negocio:** Nunca programar en duro (*hardcodear*) "Automatización e IA" dentro del código de la plataforma.

Todo lo específico de un vertical vive en una configuración versionada llamada **`VerticalPack`** (almacenada en BD y validada con JSON Schema / Zod):
* `brief_schema`: Árbol de preguntas específicas del vertical (ej. para IA/Automatización pregunta por ERP y APIs; para Ciberseguridad NIS2 pregunta por activos críticos y auditorías previas).
* `proposal_template_schema`: Campos obligatorios que los proveedores deben rellenar.
* `knockout_rules`: Reglas deterministas de descalificación automática.
* `rubric_weights`: Pesos exactos de los 12 sub-criterios y *prompts* evaluadores calibrados.
* `default_milestones_blueprint`: Estructura estándar de hitos y entregables binarios para el SOW.

**Resultado:** Abrir el 2.º y 3.er vertical en el Año 2–3 pasa de requerir 2 meses de desarrollo a **3 días de configuración y calibración de rúbrica**.

### Dominio 3: Motor de *Matching*, Capacidad y Anti-*Burnout* de Oferta
* **Pre-filtrado determinista + similitud semántica (`pgvector`):** Cruza los requisitos estructurados del pliego con `erp_connectors`, `vertical_tags`, rango de ticket y *embeddings* de casos de éxito verificados de cada boutique.
* **Control de Equidad y Salud de Red:** Incorpora en tiempo real `quarterly_capacity_slots` (para no invitar a boutiques saturadas que entregarían tarde) y `consecutive_losses` (alerta anti-quemado si un buen proveedor acumula ≥ 4 propuestas sin ganar).

### Dominio 4: Motor Híbrido "Top 3" (Trazable, Determinista y Auditable)

```mermaid
sequenceDiagram
    participant P as Proveedor (Plantilla JSON)
    participant D as Motor Determinista (SQL/TS)
    participant AI as LLM Judge (ZDR UE)
    participant H as Experto Landu (HITL)
    participant C as Cliente (Panel Top 3)

    P->>D: Envía propuesta estructurada
    D->>D: 1. Hard Knock-Outs (Presupuesto/Plazo/Garantía)
    D->>D: 2. Cálculo Paridad Tarifaria (Implícita vs Base)
    D->>D: 3. Puntuación Bayesiana Historial (25 pts)
    D->>AI: Envía pliego + propuesta sanitizada (sin identidad)
    AI-->>D: Puntuación Técnica (35) + Claridad (15) + Evidencias literales + Riesgos
    D->>H: Presenta ranking preliminar y alertas de paridad
    H->>C: Valida / ajusta (con log obligatorio) y publica Top 3
```

* **Por qué el enfoque híbrido escala mejor que "un gran prompt":**
  1. **Matemáticas en código, semántica en LLM:** El LLM nunca calcula porcentajes, ni tarifas/hora, ni la fórmula Bayesiana; solo evalúa coherencia técnica, detección de riesgos y resume pros/contras citando evidencias concretas de la propuesta.
  2. **Evaluación ciega (*Blind Scoring*):** Al LLM se le pasa la propuesta anonimizada (sin el nombre de la boutique) para eliminar sesgos de marca.
  3. **Trazabilidad y *Evals* continuos:** Cada llamada guarda versión del prompt, modelo, coste en tokens y puntuación humana final (`human_override_delta`) en **Langfuse**, permitiendo medir objetivamente la precisión del algoritmo semana a semana.

### Dominio 5: Escudo de Comunicación Anti-Desintermediación (*Leakage Shield*)
* **Antes del cierre del MSA:** Toda aclaración de dudas entre cliente y proveedores pasa por un **Tablón Q&A Anónimo Centralizado** (una pregunta respondida por el cliente se distribuye automáticamente a los 6–8 invitados, ahorrando tiempo y garantizando igualdad de condiciones).
* **Relay de Email y Mensajería:** Enmascaramiento de direcciones (`reto-042@relay.landu.es`) con detección ligera de patrones de fuga (emails corporativos, teléfonos, enlaces a webs propias) antes de desbloquear el Top 3.

### Dominio 6: Núcleo Financiero, Máquina de Estados de Hitos y *Double-Entry Ledger*

> [!CAUTION]
> **Error fatal a evitar en Marketplaces:** Nunca gestionar dinero con un simple booleano `paid = true` actualizado por un webhook. Un fallo de red, un reintento duplicado o una devolución parcial de depósito corrompen la contabilidad y bloquean auditorías.

1. **Libro Mayor Interno de Partida Doble (*Immutable Ledger*):** Cada movimiento económico (depósito de 300 €, ingreso SEPA de Hito 1, dispersión del 90 % al proveedor, retención del 10 % comisión Landu, devolución) escribe asientos inmutables (`ledger_entries`: `debit_account`, `credit_account`, `amount_cents`, `currency`, `idempotency_key`, `external_psp_ref`). La suma de créditos y débitos siempre es exactamente cero.
2. **Orquestación Duradera de Tiempos Legales:** El ciclo de vida de cada hito se ejecuta sobre un motor de *workflows* persistentes (Trigger.dev / Temporal) capaz de dormir días reales y disparar acciones legales exactas:

```mermaid
stateDiagram-v2
    [*] --> PendingFunding: Firma SOW
    PendingFunding --> EscrowFunded: Webhook SEPA vIBAN recibido
    EscrowFunded --> InProgress: Kick-off de fase
    InProgress --> DeliveredReview: Proveedor sube evidencias
    DeliveredReview --> Approved: Cliente aprueba manualmente
    DeliveredReview --> AutoApproved5D: Temporizador 5 días hábiles (Silencio Positivo)
    DeliveredReview --> Dispute72h: Cliente abre incidencia objetiva
    Dispute72h --> PunchList: Dictamen mediador (Subsanar 5-10d)
    PunchList --> DeliveredReview: Re-entrega corregida
    Dispute72h --> Approved: Dictamen favorable proveedor
    Dispute72h --> PartialRefund: Resolución ordenada
    Approved --> Settled90_10: Dispersión 90% Proveedor + 10% Factura Landu
    AutoApproved5D --> Settled90_10: Dispersión automática 90/10
    Settled90_10 --> [*]
```

---

## 4. Stack Tecnológico Recomendado (Óptimo para Escalado B2B en Europa)

| Capa | Elección Recomendada | Por qué es la mejor opción para Landu | Alternativa en H3 (>500 proy./año) |
| :--- | :--- | :--- | :--- |
| **Frontend & Portales** | **Next.js (App Router) + TypeScript** | Un único lenguaje full-stack, SSR para SEO del *Benchmarking Loop* (calculadoras públicas), despliegue instantáneo en Vercel/Cloudflare. | Mantener Next.js (escala sin límite). |
| **Backend Modular** | **TypeScript (NestJS o API Modular en tRPC/Fastify)** | Tipado estricto compartido con el frontend (Zod), arquitectura por módulos de dominio limpia y abundancia de talento senior en España/UE. | Extraer solo *AI Engine* a **Python/FastAPI** si crece equipo Data Science. |
| **Base de Datos + Vectores** | **PostgreSQL (Supabase EU Frankfurt / AWS RDS)** + **`pgvector`** | ACID estricto para el *Ledger* financiero, RLS nativo para multi-tenant, JSONB para *Vertical Packs* y búsqueda vectorial sin mantener otra BD aparte. | Réplica de lectura + **ClickHouse / BigQuery** para analítica del *Data Moat*. |
| **Workflows Duraderos y Colas** | **Trigger.dev** (o **BullMQ + Redis**) | Gestiona con fiabilidad bancaria esperas largas (5 días hábiles silencio positivo, recordatorios 72h, *deadlines* de pujas) y reintentos de webhooks/LLMs. | **Temporal.io** si el volumen supera decenas de miles de flujos simultáneos. |
| **Gateway IA y Observabilidad** | **Vercel AI SDK / LiteLLM** + **Langfuse** + Modelos ZDR UE (Azure OpenAI / Anthropic / Gemini Enterprise) | Evita *vendor lock-in* de un solo modelo, garantiza *Zero Data Retention* en Europa y permite auditar coste y calidad de cada evaluación Top 3. | Enrutamiento híbrido (modelos ligeros para extracción, modelos *reasoning* para auditoría técnica). |
| **Pagos y *Escrow* SEPA** | **Stripe Connect** (MVP Mes 2–4) → **Mangopay** (V1 Mes 5+) | Stripe permite salir en 48 h; Mangopay aporta cuentas *Escrow* vIBAN sin límite de retención de 90 días y mejor estructura de costes en transferencias SEPA altas. | Añadir conector **B2B BNPL sin recurso** (Hokodo / Billie) para pagos a 60 días en Enterprise. |
| **Firma y Facturación Legal** | **Signaturit / Yousign (eIDAS UE)** + **Facturación automatizada (VeriFactu España)** | Validez probatoria legal europea para MSA/SOW y cumplimiento obligatorio de facturación electrónica B2B / VeriFactu en España. | Integración directa con ERPs de clientes *Enterprise* (Peppol). |
| **Almacenamiento Documental** | **Cloudflare R2 / AWS S3 (Frankfurt)** con cifrado KMS | Almacena pliegos, evidencias de hitos, pólizas RC y actas de mediación con URLs pre-firmadas de corta duración. | Política de retención legal inmutable (*Object Lock* 5 años). |

---

## 5. Blindaje de Seguridad, Privacidad de Datos IA y Cumplimiento Normativo (UE)

En ventas B2B a industrias y mid-market de 30–150 empleados, la arquitectura de seguridad es un **argumento comercial decisivo**:

1. **Residencia 100 % Unión Europea:** Todos los datos en reposo y en tránsito (PostgreSQL, S3, logs, inferencia LLM) residen exclusivamente en regiones europeas (`eu-central-1` / `eu-south-2`).
2. **Garantía Contractual *Zero Data Retention* (ZDR) en IA:** Nunca usar APIs de consumo estándar que puedan retener *prompts* para entrenamiento. Todas las llamadas al *AI Brief Builder* y al *Top 3 Judge* pasan por un *gateway* con política ZDR y anonimización previa de PII (nombre de la empresa, personas y datos de contacto se sustituyen por tokens antes de enviar al LLM y se re-hidratan a la salida).
3. **Cumplimiento Normativo Financiero (PSD2 / AML):** Landu **jamás toca ni custodia dinero de terceros en cuentas bancarias propias**. El dinero viaja siempre de la cuenta del cliente al vIBAN segregado de la Entidad de Dinero Electrónico (EMI), eliminando el riesgo regulatorio ante el Banco de España.
4. **Preparación VeriFactu / Ley Crea y Crece (España):** El módulo de facturación emite automáticamente las facturas de comisión (10 % + IVA) al proveedor con trazabilidad inalterable al liquidarse cada hito, y genera el justificante contable de retención/desembolso para ambos departamentos financieros.
5. **Trazabilidad *AI Act* (Supervisión Humana):** Cada informe del Top 3 almacena la matriz exacta de puntuaciones, los extractos de evidencia y la firma del revisor experto, ofreciendo transparencia total ante clientes y proveedores.

---

## 6. Arquitectura del *Data Moat* (El Activo Defendible a 36 Meses)

El mayor error técnico de los marketplaces es borrar o dejar en PDFs sueltos los datos históricos de ejecución. En Landu, cada evento del ciclo alimenta automáticamente **3 activos de datos estructurados**:

1. **Grafo de Precios Reales por Componente (*Normalized Pricing Graph*):** Cada propuesta descompone horas y coste por bloque técnico (ej. *"Conector bidireccional SAP B1 on-premise"*, *"Pipeline OCR + validación humana"*). Con 100 retos procesados (~500 propuestas), Landu predice el coste real de mercado con un margen de error < 8 %, alimentando tanto el detector anti-inflación como las calculadoras públicas de captación SEO.
2. **Índice Dinámico de Fiabilidad de Ejecución (*Execution Reliability Score*):** Alimentado por timestamps objetivos del *Ledger* (`planned_due_date` vs. `delivered_at` vs. `approved_at`, número de iteraciones en *punch-list* y disputas). Es un dato privado imposible de replicar por directorios como Clutch o Sortlist.
3. **Producto SaaS *Landu Verified* (Año 2 — 150 €/mes):** Sobre el mismo *warehouse* analítico se expone sin esfuerzo técnico adicional un panel privado para proveedores suscritos con su **tasa de conversión por cuartil de precio, motivos anonimizados por los que pierden frente al Top 3 y demanda proyectada por stack**.

---

## 7. Hoja de Ruta Técnica Sincronizada con *Metered Funding*

| Fase | *Stage-Gate* Financiero | Qué se Construye Exactamente | Qué se Pospone Conscientemente |
| :--- | :--- | :--- | :--- |
| **Fase A (Meses 1–3)** | Tramo 1–2 (Concierge) | Esquema SQL limpio en Supabase (6 tablas nucleares) + Prototipo MVP 1 conectado a API/webhooks + n8n para matching/notificaciones + Stripe Connect para primeros hitos. | Portales complejos, chat en vivo propio, Mangopay API profunda, multi-vertical. |
| **Fase B (Meses 4–5)** | Tramo 3 (Tras ≥ 4 cierres reales) | Monolito Modular Next.js + API TypeScript + **Ledger Doble Partida** + **Trigger.dev** (silencio positivo 5d) + Migración a **Mangopay vIBAN** + Motor Top 3 con **Langfuse** + Firma eIDAS automatizada. | SSO Enterprise, B2B BNPL Net-60, app móvil, panel SaaS proveedores. |
| **Fase C (Meses 6–12)** | Tramo 4 (Escala España) | Motor de **`VerticalPacks` configurables** (apertura Vertical #2 y #3), Calculadoras públicas SSR de *Benchmarking* alimentadas por BD real y Relay de email enmascarado. | Multi-divisa fuera de zona Euro y microservicios separados. |
| **Fase D (Año 2–3)** | Escala Europea | Panel SaaS *Landu Verified* (150 €/mes), B2B BNPL (pago a 60 días sin recurso), SSO/Multi-departamento *Enterprise* y extracción opcional del *AI/Data Engine* a Python si el volumen lo justifica. | — |
