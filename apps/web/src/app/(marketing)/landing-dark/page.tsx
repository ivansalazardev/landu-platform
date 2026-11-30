import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { LanduLogo } from '@/components/ui';
import { IconArrowRight, IconCheck, IconMinus } from '../LandingIcons';
import { DarkEscrowSection } from './DarkEscrowSection';
import { DarkFoundingPartnerForm } from './DarkFoundingPartnerForm';
import { DarkHeroConsole } from './DarkHeroConsole';
import './dark-landing.css';

export const metadata: Metadata = {
  title: 'Landu (Dark-First Ingeniería) — Top 3 Auditado y Escrow SEPA',
  description:
    'Variante Dark-First Ingeniería de la landing de Landu: automatización e IA industrial a precio cerrado con Top 3 auditado en 5 días hábiles y Escrow SEPA.',
};

const TELEMETRY_SPECS = [
  {
    figure: '5 días',
    label: 'Del reto al Top 3 cerrado',
    detail: '9 bloques técnicos homogéneos.',
  },
  {
    figure: '100 pts',
    label: 'Rúbrica auditable',
    detail: 'Evaluación ciega UE + revisión HITL.',
  },
  {
    figure: '20/40/30/10',
    label: 'Escrow SEPA por hitos',
    detail: 'Liberación solo contra KPI binario.',
  },
  {
    figure: 'EU-ZDR',
    label: 'Residencia Frankfurt',
    detail: 'Cero PII a LLMs · RC ≥ 300k\u00A0€.',
  },
];

const ERP_ECOSYSTEM = [
  'SAP Business One',
  'Microsoft Business Central',
  'Odoo Enterprise',
  'Sage 200',
];

const COMPARISON_ROWS = [
  {
    dimension: 'Propuestas',
    old: '20 PDFs incomparables con alcances ambiguos y letra pequeña.',
    landu: 'Exactamente 3 ofertas homogéneas (9 bloques a precio cerrado) con paridad auditada.',
  },
  {
    dimension: 'Selección',
    old: 'Subasta al precio más bajo en portales freelance sin seguro ni responsabilidad.',
    landu: 'Rúbrica de 100 puntos con filtros deterministas, historial Bayesiano y validación HITL.',
  },
  {
    dimension: 'Ejecución',
    old: 'Efecto bait-and-switch: vende el socio senior y ejecuta un perfil junior por horas.',
    landu: 'Custodia Escrow SEPA (20/40/30/10) con cláusula Hito 1 Discovery y ratio senior verificado.',
  },
  {
    dimension: 'Cumplimiento',
    old: 'Fuga de datos corporativos en herramientas IA sin residencia UE ni ZDR.',
    landu: '100\u00A0% residencia UE (Frankfurt), cero PII enviado a LLMs y RC TIC ≥ 300.000\u00A0€.',
  },
];

const USE_CASES = [
  {
    erp: 'SAP Business One',
    title: 'Lectura OCR de albaranes y pedidos PDF con volcado automático',
    budget: '22.000\u00A0€ – 32.000\u00A0€',
    duration: '7 semanas',
    kpi: '≥ 97,5\u00A0% lectura sin intervención manual',
  },
  {
    erp: 'Microsoft Business Central',
    title: 'Conciliación bancaria, facturas proveedor y alertas de tesorería',
    budget: '18.000\u00A0€ – 28.000\u00A0€',
    duration: '6 semanas',
    kpi: '−28\u00A0h/semana en cierre contable mensual',
  },
  {
    erp: 'Odoo Enterprise',
    title: 'Previsión de demanda y reposición multi-almacén con modelos tabulares',
    budget: '26.000\u00A0€ – 42.000\u00A0€',
    duration: '9 semanas',
    kpi: 'MAPE < 8,5\u00A0% sobre 1.200 SKUs activos',
  },
];

const PROTOCOL_STEPS = [
  {
    num: '01',
    sla: '15 min',
    title: 'AI Brief Builder',
    desc: '12 preguntas guiadas sin jerga que convierten el problema en un pliego técnico comparable con Pain Score.',
    meta: 'PII sanitizado · Frankfurt',
  },
  {
    num: '02',
    sla: '4–6 boutiques',
    title: 'Licitación ciega',
    desc: 'Invitación privada por conector ERP y capacidad real, con tablón Q&A anónimo y filtro anti-fuga.',
    meta: 'Depósito 300\u00A0€ reembolsable',
  },
  {
    num: '03',
    sla: '5 días hábiles',
    title: 'Auditoría Top 3',
    desc: 'Paridad tarifaria, evaluación ciega de los 9 bloques y validación humana experta con riesgo honesto.',
    meta: 'Rúbrica 100 pts auditable',
  },
  {
    num: '04',
    sla: '20/40/30/10',
    title: 'SOW + Escrow SEPA',
    desc: 'Firma eIDAS, vIBAN segregado, silencio positivo legal de 5 días hábiles y mediación técnica en < 72\u00A0h.',
    meta: 'Partida doble · VeriFactu',
  },
];

const ECONOMIC_RULES = [
  {
    figure: '300\u00A0€',
    title: 'Depósito anti-curiosos 100\u00A0% reembolsable',
    desc: 'Se descuenta íntegro del Hito 1 al adjudicar. Si Landu no entrega 3 ofertas auditadas en 5 días hábiles, se devuelve en 24\u00A0h.',
  },
  {
    figure: '10\u00A0% + IVA',
    title: 'Comisión exclusivamente sobre éxito',
    desc: '0\u00A0€ de licencia para empresas y 0\u00A0€/mes Año 1 para boutiques fundadoras. Facturación VeriFactu solo al aprobar cada hito.',
  },
  {
    figure: 'EU-ZDR',
    title: 'Soberanía europea y RC TIC ≥ 300k\u00A0€',
    desc: 'Cero PII enviado a LLMs (Frankfurt eu-central-1), pacto de no elusión de 18 meses y póliza RC profesional verificada.',
  },
];

export default function DarkLandingPage() {
  return (
    <main id="main-content" className="ld-root">
      {/* Subtle Variant Switcher Bar for Side-by-Side Comparison */}
      <div className="ld-variant-bar">
        <div className="container ld-variant-inner">
          <span className="font-mono ld-variant-label">
            Variante B · Dark-First Ingeniería (Obsidian · Petrol · Signal Sage)
          </span>
          <Link href="/" className="ld-variant-link">
            Comparar con Editorial Fintech (/)
            <IconArrowRight />
          </Link>
        </div>
      </div>

      {/* 1. MONUMENTAL DARK HERO + INTERACTIVE AUDIT CONSOLE */}
      <DarkHeroConsole />

      {/* 2. VERCEL-STYLE PRECISION TELEMETRY STRIP */}
      <section className="ld-telemetry" aria-label="Indicadores técnicos del modelo Landu">
        <div className="container">
          <div className="ld-telemetry-grid">
            {TELEMETRY_SPECS.map((spec) => (
              <div key={spec.label} className="ld-telemetry-cell">
                <span className="font-mono ld-telemetry-val">{spec.figure}</span>
                <span className="ld-telemetry-label">{spec.label}</span>
                <span className="ld-telemetry-detail">{spec.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ERP ECOSYSTEM QUIET STRIP */}
      <section className="ld-erp-strip" aria-label="Integración con ecosistemas ERP">
        <div className="container ld-erp-row">
          <span className="font-mono ld-erp-caption">CONECTORES ERP AUDITADOS</span>
          <ul className="ld-erp-list">
            {ERP_ECOSYSTEM.map((erp) => (
              <li key={erp} className="ld-erp-item">
                {erp}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. DIRECT ROW-BY-ROW ARCHITECTURAL COMPARISON */}
      <section className="ld-band">
        <div className="container">
          <div className="ld-head">
            <span className="font-mono ld-kicker">Posicionamiento fiduciario</span>
            <h2 className="ld-h2">Ni subasta freelance ni consultora de horas abiertas.</h2>
            <p className="ld-lead">
              <strong>Landu</strong> proviene del euskera <em>labrar</em>: trabajamos la ambigüedad
              operativa hasta convertirla en un contrato técnico verificable antes de mover un solo
              euro.
            </p>
          </div>

          <div
            className="ld-matrix"
            role="table"
            aria-label="Comparativa entre compra tradicional y estándar Landu"
          >
            <div className="ld-matrix-head" role="row">
              <div role="columnheader">Criterio</div>
              <div role="columnheader">Compra B2B tradicional</div>
              <div className="ld-matrix-head-landu" role="columnheader">
                Estándar Landu
              </div>
            </div>

            {COMPARISON_ROWS.map((row) => (
              <div key={row.dimension} className="ld-matrix-row" role="row">
                <div className="ld-matrix-dim" role="rowheader">
                  {row.dimension}
                </div>
                <div className="ld-matrix-old" role="cell">
                  <IconMinus className="ld-icon-muted" />
                  <span>{row.old}</span>
                </div>
                <div className="ld-matrix-landu" role="cell">
                  <IconCheck className="ld-check-sage" />
                  <span>{row.landu}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. INDUSTRIAL USE CASES + DARK-FRAMED EDITORIAL PHOTOGRAPHY */}
      <section className="ld-band ld-band-elevated">
        <div className="container">
          <div className="ld-head-split">
            <div className="ld-head ld-head-flush">
              <span className="font-mono ld-kicker">Vertical mid-market europeo</span>
              <h2 className="ld-h2">
                Automatización conectada a tu ERP, medida en horas ahorradas.
              </h2>
              <p className="ld-lead">
                Empresas de <span className="font-mono">2–50{'\u00A0'}M€</span> con proyectos
                cerrados entre <span className="font-mono">15.000{'\u00A0'}€</span> y{' '}
                <span className="font-mono">45.000{'\u00A0'}€</span>.
              </p>
            </div>
            <Link href="/calculadora-precios" className="ld-btn-secondary">
              Calcular presupuesto ERP
              <IconArrowRight />
            </Link>
          </div>

          <div className="ld-feature-grid">
            <figure className="ld-photo-figure">
              <div className="ld-photo-frame">
                <img
                  src="/images/landu-industrial-ops.jpg"
                  alt="Dirección de Operaciones e ingeniería revisando especificaciones técnicas de integración ERP junto a planta industrial europea"
                  width={1280}
                  height={714}
                  loading="lazy"
                  decoding="async"
                  className="ld-photo-img"
                />
              </div>
              <figcaption className="ld-photo-caption">
                <span>Ingeniería europea aplicada a planta, distribución y finanzas.</span>
                <span className="font-mono ld-photo-meta">20–250 EMPLEADOS · UE</span>
              </figcaption>
            </figure>

            <div className="ld-blueprints">
              {USE_CASES.map((uc) => (
                <article key={uc.erp} className="ld-blueprint-row">
                  <div className="ld-blueprint-top">
                    <span className="font-mono ld-blueprint-erp">{uc.erp}</span>
                    <span className="font-mono ld-blueprint-budget">{uc.budget}</span>
                  </div>
                  <h3 className="ld-blueprint-title">{uc.title}</h3>
                  <div className="ld-blueprint-meta">
                    <span>{uc.duration}</span>
                    <span className="ld-blueprint-dot" aria-hidden="true">
                      /
                    </span>
                    <span className="font-mono ld-blueprint-kpi">{uc.kpi}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. 4-STAGE ARCHITECTURAL PIPELINE */}
      <section className="ld-band">
        <div className="container">
          <div className="ld-head">
            <span className="font-mono ld-kicker">Protocolo estandarizado</span>
            <h2 className="ld-h2">De cuello de botella difuso a producción en 4 fases.</h2>
            <p className="ld-lead">
              Ninguna boutique presupuesta a ciegas y ninguna empresa firma sin conocer los riesgos
              técnicos ni el criterio binario de aceptación de cada hito.
            </p>
          </div>

          <ol className="ld-pipeline">
            {PROTOCOL_STEPS.map((step) => (
              <li key={step.num} className="ld-pipe-step">
                <div className="ld-pipe-head">
                  <span className="font-mono ld-pipe-num">{step.num}</span>
                  <span className="font-mono ld-pipe-sla">{step.sla}</span>
                </div>
                <h3 className="ld-pipe-title">{step.title}</h3>
                <p className="ld-pipe-desc">{step.desc}</p>
                <span className="font-mono ld-pipe-meta">{step.meta}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. INTERACTIVE SEPA ESCROW & DOUBLE-ENTRY LEDGER */}
      <DarkEscrowSection />

      {/* 8. SYMMETRIC ECONOMIC GUARANTEES */}
      <section className="ld-band">
        <div className="container">
          <div className="ld-head">
            <span className="font-mono ld-kicker">Economía simétrica</span>
            <h2 className="ld-h2">Reglas explícitas antes de iniciar tu licitación.</h2>
            <p className="ld-lead">
              Protegemos por igual el capital de la empresa cliente y el tiempo de ingeniería senior
              de cada boutique verificada.
            </p>
          </div>

          <div className="ld-rules-grid">
            {ECONOMIC_RULES.map((rule) => (
              <div key={rule.figure} className="ld-rule-col">
                <span className="font-mono ld-rule-num">{rule.figure}</span>
                <h3 className="ld-rule-title">{rule.title}</h3>
                <p className="ld-rule-desc">{rule.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FOUNDING PARTNER APPLICATION (#founding-partner-dark) */}
      <section id="founding-partner-dark" className="ld-band ld-band-elevated">
        <div className="container">
          <div className="ld-fp-grid">
            <aside className="ld-fp-aside">
              <span className="font-mono ld-kicker">Convocatoria España · 30 plazas</span>
              <h2 className="ld-fp-title">Solicitud de admisión Founding Partner</h2>
              <p className="ld-fp-lead">
                Buscamos boutiques de automatización, ERP e IA aplicada con alto ratio senior y
                entregas verificables en producción.
              </p>

              <ul className="ld-fp-list">
                <li>
                  <IconCheck className="ld-check-sage" />
                  <span>
                    <strong>0{'\u00A0'}€/mes durante el Año 1</strong> y comisión de éxito del 10
                    {'\u00A0'}% + IVA.
                  </span>
                </li>
                <li>
                  <IconCheck className="ld-check-sage" />
                  <span>
                    <strong>Pliegos cerrados sin ruido</strong> (Pain Score ≥ 13/20) frente a 4–6
                    boutiques pares.
                  </span>
                </li>
                <li>
                  <IconCheck className="ld-check-sage" />
                  <span>
                    <strong>Cobro SEPA protegido</strong> con silencio positivo legal a los 5 días
                    hábiles.
                  </span>
                </li>
                <li>
                  <IconCheck className="ld-check-sage" />
                  <span>
                    <strong>Auditoría rápida en ≤ 48{'\u00A0'}h</strong> mediante verificación de 2
                    referencias y alta KYB.
                  </span>
                </li>
              </ul>

              <div className="font-mono ld-fp-reqs">
                Requisitos: 6–30 ing. · RC TIC ≥ 300.000{'\u00A0'}€ · Paridad tarifaria
              </div>
            </aside>

            <DarkFoundingPartnerForm />
          </div>
        </div>
      </section>

      {/* 10. CLOSING DARK MONOLITH CTA */}
      <section className="ld-band ld-band-closing">
        <div className="container">
          <div className="ld-closing-box">
            <div className="ld-console-seam" aria-hidden="true" />
            <LanduLogo size="md" tone="dark" />
            <h2 className="ld-closing-title">
              Convierte un cuello de botella operativo en 3 propuestas auditadas esta semana.
            </h2>
            <p className="ld-closing-sub">
              Empieza con el AI Brief Builder (15 minutos, 100{'\u00A0'}% EU-ZDR) y recibe tu pliego
              estructurado listo para licitación privada.
            </p>
            <div className="ld-hero-ctas">
              <Link href="/brief-builder" className="ld-btn-primary">
                Estructurar mi Reto
                <IconArrowRight />
              </Link>
              <Link href="/calculadora-precios" className="ld-btn-secondary">
                Calcular Presupuesto ERP
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
