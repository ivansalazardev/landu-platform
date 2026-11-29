# 04. Base de Datos MVP, Contabilidad de la Innovación y Modelo Financiero Lean — Landu

Este documento instrumenta los **Apartados 6, 8 y 9** del Lean Business Plan con el esquema técnico de datos del MVP y las proyecciones mensuales de caja y rentabilidad conectadas a *Metered Funding*.

---

## 1. Esquema Relacional Mínimo para el MVP (Supabase / PostgreSQL o Airtable)

Para operar los primeros 50 retos sin deuda técnica y alimentar desde el Día 1 el **Moat de Datos Privados**, la base de datos requiere únicamente **6 tablas nucleares**:

```sql
-- 1. Proveedores Curados (Supply)
CREATE TABLE providers (
    id UUID PRIMARY KEY,
    company_name TEXT NOT NULL,
    tax_id TEXT UNIQUE NOT NULL,
    team_size INT NOT NULL,
    senior_ratio NUMERIC(4,2),             -- ej. 0.65 (65% seniors)
    declared_blended_rate NUMERIC(8,2),    -- €/hora declarada en onboarding para control de paridad
    rc_insurance_verified BOOLEAN DEFAULT FALSE,
    kyb_escrow_ready BOOLEAN DEFAULT FALSE,-- CRÍTICO: listo para cobrar sin bloqueo bancario
    reference_audit_score NUMERIC(4,2),    -- Nota inicial sobre 20.00 (Cold Start)
    completed_projects_count INT DEFAULT 0,
    historical_landu_score NUMERIC(4,2),   -- Nota acumulada sobre 25.00
    consecutive_losses INT DEFAULT 0,      -- Alerta de Burnout si >= 4
    quarterly_capacity_slots INT DEFAULT 2,
    vertical_tags TEXT[],
    erp_connectors TEXT[]
);

-- 2. Retos Publicados (Demand)
CREATE TABLE challenges (
    id UUID PRIMARY KEY,
    client_company TEXT NOT NULL,
    client_size_employees INT,
    acquisition_channel TEXT,              -- 'outbound_signal', 'benchmark_calc', 'cluster_partner', 'repeat'
    pain_score INT CHECK (pain_score BETWEEN 0 AND 20),
    commitment_type TEXT,                  -- 'agenda_lock' vs 'refundable_deposit_300'
    budget_min NUMERIC(10,2),
    budget_max NUMERIC(10,2),
    target_weeks INT,
    standardized_rfp_md TEXT,
    status TEXT,                           -- 'draft', 'published', 'top3_delivered', 'closed_won', 'closed_lost', 'ghosted'
    published_at TIMESTAMPTZ,
    top3_delivered_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    landu_hours_spent NUMERIC(5,2) DEFAULT 0
);

-- 3. Propuestas Estandarizadas y Puntuación Top 3
CREATE TABLE proposals (
    id UUID PRIMARY KEY,
    challenge_id UUID REFERENCES challenges(id),
    provider_id UUID REFERENCES providers(id),
    fixed_price NUMERIC(10,2) NOT NULL,
    estimated_hours INT NOT NULL,
    implied_hourly_rate NUMERIC(8,2) GENERATED ALWAYS AS (fixed_price / NULLIF(estimated_hours, 0)) STORED,
    monthly_run_cost NUMERIC(8,2),
    delivery_weeks INT NOT NULL,
    knockout_passed BOOLEAN DEFAULT TRUE,
    score_tech_35 NUMERIC(4,2),
    score_history_25 NUMERIC(4,2),
    score_viability_25 NUMERIC(4,2),
    score_clarity_15 NUMERIC(4,2),
    total_score_100 NUMERIC(5,2),
    selected_in_top3 BOOLEAN DEFAULT FALSE,
    is_winner BOOLEAN DEFAULT FALSE
);

-- 4. Contratos e Hitos en Escrow (Fuente del Moat Real)
CREATE TABLE milestones (
    id UUID PRIMARY KEY,
    challenge_id UUID REFERENCES challenges(id),
    provider_id UUID REFERENCES providers(id),
    milestone_number INT CHECK (milestone_number BETWEEN 1 AND 4),
    amount_eur NUMERIC(10,2) NOT NULL,
    landu_fee_eur NUMERIC(10,2) NOT NULL,
    planned_due_date DATE NOT NULL,
    escrow_funded_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,               -- Mide desviación exacta en días (planned vs real)
    dispute_opened BOOLEAN DEFAULT FALSE
);

-- 5. Registro de Experimentos Lean (Validation Board vivo)
CREATE TABLE lean_experiments (
    code TEXT PRIMARY KEY,                 -- 'E1' a 'E7'
    hypothesis_id TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    pass_threshold NUMERIC(8,2) NOT NULL,
    measured_value NUMERIC(8,2),
    decision TEXT                          -- 'running', 'persevere', 'iterate', 'pivot'
);
```

---

## 2. Fórmulas Clave de Contabilidad de la Innovación (Revisión Semanal)

1. **Liquidity Fill Rate (Meta $\ge 80\%$):**
   $$\text{Fill Rate} = \frac{\text{Retos con } \ge 4 \text{ propuestas aptas (sin KO) en } \le 5 \text{ días hábiles}}{\text{Total Retos Publicados en la Cohorte}}$$

2. **Índice de Quemado de Oferta (*Provider Burnout Alert*):**
   Cualquier proveedor con `consecutive_losses >= 4` dispara automáticamente una llamada de 15 min o informe de *benchmarking* explicándole exactamente en qué cuartil quedó su precio y su arquitectura frente a los ganadores, y garantizándole invitación prioritaria en un reto de encaje 95 %.

3. **Métrica del Moat de Ejecución (*Execution Reliability Score*):**
   $$\text{ERS Proveedor} = 100 - \left(1{,}5 \times \%\text{Desvío Medio Plazo} + 2{,}5 \times \%\text{Sobrecoste Solicitudes Cambio} + 25 \times \text{Disputas Culpables}\right)$$

---

## 3. Modelo Financiero Mensualizado Año 1 (Flujo Operativo Lean)

A diferencia de un plan clásico que gasta linealmente desde el Mes 1, aquí el gasto operativo crece **únicamente al superar los *Stage-Gates***:

| Mes | Fase / *Gate* | Retos Publ. | Cierres Nuevos | GMV Firmado (€) | Ingreso Cobrado por Hitos Liquidados (€)* | Costes Directos Ops/Escrow (€)** | Estructura Fija + Tech + Outbound (€) | Flujo Neto Mensual (€) | Caja Acumulada Consumida (€) |
| :-: | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| **M1** | Fase 0–1 (Supply) | 0 | 0 | 0 | 0 | 0 | 4.500 | -4.500 | -4.500 |
| **M2** | Concierge MVP 1 | 6 | 1 | 22.000 | 440 *(Hito 1)* | 350 | 4.800 | -4.710 | -9.210 |
| **M3** | **Gate 2 (Validación)** | 8 | 3 | 66.000 | 2.860 | 1.450 | 5.200 | -3.790 | -13.000 |
| **M4** | Inicio Build V1 | 9 | 3 | 72.000 | 6.100 | 1.900 | 11.500 *(Dev V1)* | -7.300 | -20.300 |
| **M5** | **Gate 3 (Lanzam. V1)** | 10 | 4 | 100.000 | 8.400 | 2.100 | 12.000 *(Dev V1)* | -5.700 | -26.000 |
| **M6** | Escala Inicial | 11 | 4 | 100.000 | 10.200 | 2.200 | 9.500 | -1.500 | **-27.500** *(Valle máx.)* |
| **M7** | Optimización | 12 | 5 | 125.000 | 11.800 | 2.400 | 9.800 | -400 | -27.900 |
| **M8** | Benchmarking Inbound | 13 | 5 | 130.000 | 13.100 | 2.500 | 10.200 | **+400** *(Break-even)* | -27.500 |
| **M9** | Consolidación | 14 | 6 | 150.000 | 14.600 | 2.750 | 10.800 | +1.050 | -26.450 |
| **M10** | Recurrencia Clientes | 15 | 6 | 156.000 | 15.800 | 2.850 | 11.500 | +1.450 | -25.000 |
| **M11** | Prep. Vertical #2 | 16 | 7 | 182.000 | 17.400 | 3.100 | 12.500 | +1.800 | -23.200 |
| **M12** | **Gate 4 (Año 2)** | 16 | 7 | 182.000 | 18.700 | 3.200 | 13.200 | +2.300 | -20.900 |
| **TOTAL AÑO 1** | — | **130** | **51 firm. (~30 compl.)** | **1.285.000 €** *(~750k € liq.)* | **119.400 €** *(devengado cobrado)* | **24.800 €** | **115.500 €** | **-20.900 €** | **Valle máx: ~28k €** |

*\*Nota de Tesorería Realista:* Existe un desfase natural de 30–60 días entre el **GMV Firmado** y el **GMV Liquidado por Hitos** (sobre el que Landu cobra el 10 %). En el cuadro superior, aunque se firmen 51 contratos a lo largo del año (con aceleración en Q3–Q4), aproximadamente el equivalente a ~30–35 proyectos completos llegan a liquidar todos sus hitos dentro del ejercicio fiscal del Año 1, dejando en el Mes 12 una bolsa de ingresos ya firmados (*backlog* en *Escrow*) de > 45.000 € en comisiones para cobrar en Q1 del Año 2.
*\*\*Nota sobre Dedicación Fundadora:* En Meses 1–5 la estructura fija asume compensación austera de *bootstrapping* para fundadores y subcontratación/sprints acotados para V1; si se incorpora salario de mercado completo desde Mes 1 con ronda pre-seed de 150k €, el valle de caja se sitúa en ~65.000 €–75.000 €, holgadamente cubierto.

---

## 4. Comparativa de Escenarios a 3 Años (Sensibilidad Estratégica)

| Métrica Anual (Año 3) | Escenario Conservador (1 Vertical Profundo, Bootstrapped) | Escenario Base Lean (2–3 Verticales España) | Escenario Acelerado Pre-Seed (Multi-vertical + Europa Sur) |
| :--- | :-: | :-: | :-: |
| **Retos Cualificados Publicados** | 550 | 950 | 1.850 |
| **Tasa de Cierre (*Close Rate*)** | 36 % | 44 % | 46 % |
| **Proyectos Cerrados / Año** | **198** | **420** | **850** |
| **Ticket Medio (AOV)** | 26.000 € | 30.000 € | 32.000 € |
| **GMV Transaccionado** | **5.148.000 €** | **12.600.000 €** | **27.200.000 €** |
| **Ingresos Transaccionales (Take Rate neto ~9,6–10 %)** | 514.800 € | 1.260.000 € | 2.611.000 € |
| **Ingresos SaaS *Landu Verified* (150 €/mes)** | 126.000 € *(70 prov.)* | 324.000 € *(180 prov.)* | 648.000 € *(360 prov.)* |
| **Ingresos Totales** | **640.800 €** | **1.584.000 €** | **3.259.000 €** |
| **Margen Bruto post-Costes Directos (%)** | 82 % | 85 % | 87 % |
| **Estructura Operativa (Equipo + Mkt + Cloud)** | 460.000 € *(8–9 pers.)* | 1.150.000 € *(16–18 pers.)* | 2.450.000 € *(32–35 pers.)* |
| **EBITDA Neto (€ / %)** | **+180.800 € (28,2 %)** | **+434.000 € (27,4 %)** | **+809.000 € (24,8 %)** |
