import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { Button, LanduLogo } from '@/components/ui';
import { EscrowSimulator } from './EscrowSimulator';
import { FoundingPartnerForm } from './FoundingPartnerForm';
import { HeroInteractive } from './HeroInteractive';
import { IconArrowRight, IconCheck, IconMinus } from './LandingIcons';
import './landing.css';

export const metadata: Metadata = {
  title: 'Landu — Tu CTO externo de automatización e IA industrial · Top 3 Auditado y Escrow SEPA',
  description:
    'Landu transforma un problema operativo difuso en las 3 mejores propuestas técnicas a precio cerrado en 5 días hábiles, con pagos protegidos en Escrow SEPA por 4 hitos (20/40/30/10).',
  openGraph: {
    title: 'Landu — IA e ingeniería industrial sin riesgo · Top 3 Auditado',
    description:
      '3 propuestas técnicas comparables a precio cerrado en 5 días hábiles, auditadas bajo rúbrica de 100 puntos y protegidas en Escrow SEPA (20/40/30/10).',
    type: 'website',
    locale: 'es_ES',
    images: [
      {
        url: '/images/landu-industrial-ops.jpg',
        width: 1280,
        height: 714,
        alt: 'Dirección de Operaciones e ingeniería revisando especificaciones técnicas de integración ERP',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Landu — Top 3 Auditado y Escrow SEPA para automatización e IA',
    description:
      'Del cuello de botella operativo a 3 propuestas cerradas y auditadas en 5 días hábiles.',
  },
};

const ERP_ECOSYSTEM = [
  'SAP Business One',
  'Microsoft Business Central',
  'Odoo Enterprise',
  'Sage 200',
];

const EU_GUARANTEES = ['GDPR · EU-ZDR Frankfurt', 'eIDAS', 'VeriFactu'];

const EDITORIAL_METRICS = [
  {
    figure: '5 días',
    label: 'Del cuello de botella al Top 3 cerrado',
    detail: '9 bloques técnicos homogéneos y comparables.',
  },
  {
    figure: '100 pts',
    label: 'Rúbrica matemática auditable',
    detail: 'Evaluación ciega UE + revisión humana experta.',
  },
  {
    figure: '20/40/30/10',
    label: 'Custodia Escrow SEPA por hitos',
    detail: 'Pago únicamente contra entregables binarios.',
  },
  {
    figure: '0\u00A0€',
    label: 'Licencia de plataforma para empresas',
    detail: 'Depósito de 300\u00A0€ 100\u00A0% deducible en el Hito 1.',
  },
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
    landu: 'Rúbrica de 100 puntos con filtros deterministas, historial Bayesiano y revisión HITL.',
  },
  {
    dimension: 'Ejecución',
    old: 'Efecto bait-and-switch: vende el socio senior y ejecuta un perfil junior por horas.',
    landu: 'Custodia Escrow SEPA (20/40/30/10) con cláusula Hito 1 Discovery y ratio senior auditado.',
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

export default function MarketingHomePage() {
  return (
    <main id="main-content" className="lp-root">
      {/* 1. MONUMENTAL EDITORIAL HERO + WIDE FLOATING PRODUCT STAGE */}
      <HeroInteractive />

      {/* 2. QUIET ARCHITECTURAL TRUST BAR */}
      <section className="lp-trust-bar" aria-label="Ecosistemas ERP y garantías europeas">
        <div className="container lp-trust-row">
          <div className="lp-trust-group">
            <span className="lp-trust-caption">Integración ERP</span>
            <ul className="lp-trust-list">
              {ERP_ECOSYSTEM.map((erp) => (
                <li key={erp} className="lp-trust-wordmark">
                  {erp}
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-trust-divider" aria-hidden="true" />
          <div className="lp-trust-group">
            <ul className="lp-trust-list">
              {EU_GUARANTEES.map((seal) => (
                <li key={seal} className="lp-trust-seal">
                  {seal}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. SWISS EDITORIAL METRICS BAND (ZERO CARDS) */}
      <section className="lp-band lp-band-paper" aria-label="Indicadores clave del modelo Landu">
        <div className="container">
          <div className="lp-metrics-grid">
            {EDITORIAL_METRICS.map((item) => (
              <div key={item.label} className="lp-metric-col">
                <span className="lp-metric-figure">{item.figure}</span>
                <span className="lp-metric-label">{item.label}</span>
                <p className="lp-metric-detail">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. POSITIONING MATRIX — DIRECT ROW-BY-ROW COMPARISON TABLE */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="lp-h2">
              Ni subasta freelance ni consultora de horas abiertas.
            </h2>
            <p className="lp-lead">
              <strong>Landu</strong> proviene del euskera <em>labrar</em>: trabajamos la ambigüedad
              operativa hasta convertirla en un contrato técnico verificable antes de mover un solo
              euro.
            </p>
          </div>

          <div className="lp-matrix" role="table" aria-label="Comparativa entre compra tradicional y estándar Landu">
            <div className="lp-matrix-head" role="row">
              <div className="lp-matrix-col-dim" role="columnheader">
                Criterio
              </div>
              <div className="lp-matrix-col-old" role="columnheader">
                Compra B2B tradicional
              </div>
              <div className="lp-matrix-col-landu" role="columnheader">
                Estándar Landu
              </div>
            </div>

            {COMPARISON_ROWS.map((row) => (
              <div key={row.dimension} className="lp-matrix-row" role="row">
                <div className="lp-matrix-dim" role="rowheader">
                  {row.dimension}
                </div>
                <div className="lp-matrix-old" role="cell">
                  <IconMinus className="lp-matrix-icon-old" />
                  <span>{row.old}</span>
                </div>
                <div className="lp-matrix-landu" role="cell">
                  <IconCheck className="lp-matrix-icon-landu" />
                  <span>{row.landu}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. EDITORIAL PHOTOGRAPHY + BORDERLESS ERP USE CASES */}
      <section className="lp-band lp-band-paper">
        <div className="container">
          <div className="lp-section-header-split">
            <div className="lp-section-header lp-section-header-flush">
              <h2 className="lp-h2">
                Automatización conectada a tu ERP, medida en horas ahorradas.
              </h2>
              <p className="lp-lead">
                Diseñado para Dirección General, Operaciones y Finanzas en empresas europeas de{' '}
                <span className="font-mono">2–50{'\u00A0'}M€</span> con proyectos cerrados entre{' '}
                <span className="font-mono">15.000{'\u00A0'}€</span> y{' '}
                <span className="font-mono">45.000{'\u00A0'}€</span>.
              </p>
            </div>
            <Button variant="outline" href="/calculadora-precios">
              Calcular presupuesto ERP
              <IconArrowRight />
            </Button>
          </div>

          <div className="lp-editorial-feature">
            <figure className="lp-feature-photo">
              <div className="lp-feature-photo-frame">
                <img
                  src="/images/landu-industrial-ops.jpg"
                  alt="Dirección de Operaciones e ingeniería revisando especificaciones técnicas de integración ERP junto a planta industrial europea"
                  width={1280}
                  height={714}
                  loading="lazy"
                  decoding="async"
                  className="lp-feature-img"
                />
              </div>
              <figcaption className="lp-feature-caption">
                <span>Ingeniería europea aplicada a planta, distribución y finanzas.</span>
                <span className="font-mono lp-feature-meta">20–250 empleados · UE</span>
              </figcaption>
            </figure>

            <div className="lp-usecase-list">
              {USE_CASES.map((uc) => (
                <article key={uc.erp} className="lp-usecase-item">
                  <div className="lp-usecase-item-top">
                    <span className="lp-usecase-erp">{uc.erp}</span>
                    <span className="font-mono lp-usecase-price">{uc.budget}</span>
                  </div>
                  <h3 className="lp-usecase-heading">{uc.title}</h3>
                  <div className="lp-usecase-foot">
                    <span>{uc.duration}</span>
                    <span className="lp-usecase-dot" aria-hidden="true">
                      ·
                    </span>
                    <span className="lp-usecase-kpi">{uc.kpi}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. HORIZONTAL SWISS TIMELINE — 4-STAGE PROTOCOL */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="lp-h2">De cuello de botella difuso a producción en 4 fases.</h2>
            <p className="lp-lead">
              Ninguna boutique presupuesta a ciegas y ninguna empresa firma sin conocer los riesgos
              técnicos ni el criterio binario de aceptación de cada hito.
            </p>
          </div>

          <ol className="lp-timeline">
            {PROTOCOL_STEPS.map((step) => (
              <li key={step.num} className="lp-timeline-step">
                <div className="lp-timeline-marker">
                  <span className="font-mono lp-timeline-num">{step.num}</span>
                  <span className="font-mono lp-timeline-sla">{step.sla}</span>
                </div>
                <h3 className="lp-timeline-title">{step.title}</h3>
                <p className="lp-timeline-desc">{step.desc}</p>
                <span className="font-mono lp-timeline-meta">{step.meta}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. FULL-BLEED OBSIDIAN FINANCIAL ARCHITECTURE */}
      <EscrowSimulator />

      {/* 8. SYMMETRIC ECONOMIC GUARANTEES (PURE TYPOGRAPHIC COLUMNS) */}
      <section className="lp-band lp-band-paper">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="lp-h2">Transparencia económica simétrica.</h2>
            <p className="lp-lead">
              Reglas explícitas antes de iniciar la licitación para proteger por igual el capital de
              la empresa y el tiempo de ingeniería senior.
            </p>
          </div>

          <div className="lp-rules-columns">
            {ECONOMIC_RULES.map((rule) => (
              <div key={rule.figure} className="lp-rule-col">
                <span className="font-mono lp-rule-num">{rule.figure}</span>
                <h3 className="lp-rule-title">{rule.title}</h3>
                <p className="lp-rule-text">{rule.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FOUNDING PARTNER CHAPTER (#founding-partner) */}
      <section id="founding-partner" className="lp-band lp-band-stone">
        <div className="container">
          <div className="lp-fp-layout">
            <aside className="lp-fp-aside">
              <span className="lp-fp-eyebrow">Convocatoria fundadora · 30 plazas</span>
              <h2 className="lp-fp-title">Solicitud de admisión Founding Partner</h2>
              <p className="lp-fp-lead">
                Buscamos boutiques en España de automatización, ERP e IA aplicada con alto ratio
                senior y casos reales en producción.
              </p>

              <ul className="lp-fp-list">
                <li>
                  <IconCheck className="lp-fp-check" />
                  <span>
                    <strong>0{'\u00A0'}€/mes durante el Año 1</strong> y comisión de éxito del 10
                    {'\u00A0'}% + IVA.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-fp-check" />
                  <span>
                    <strong>Pliegos cerrados sin ruido</strong> (Pain Score ≥ 13/20) frente a solo
                    4–6 boutiques pares.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-fp-check" />
                  <span>
                    <strong>Cobro SEPA protegido</strong> por silencio positivo a los 5 días
                    hábiles.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-fp-check" />
                  <span>
                    <strong>Auditoría rápida en ≤ 48{'\u00A0'}h</strong> mediante verificación de 2
                    referencias y alta KYB.
                  </span>
                </li>
              </ul>

              <div className="font-mono lp-fp-reqs">
                Requisitos: 6–30 ing. · RC TIC ≥ 300.000{'\u00A0'}€ · Paridad tarifaria
              </div>
            </aside>

            <FoundingPartnerForm />
          </div>
        </div>
      </section>

      {/* 10. MONUMENTAL CLOSING CTA */}
      <section className="lp-band lp-band-white lp-band-closing">
        <div className="container">
          <div className="lp-closing-frame">
            <LanduLogo size="md" tone="dark" />
            <h2 className="lp-closing-title">
              Convierte un cuello de botella operativo en 3 propuestas auditadas esta semana.
            </h2>
            <p className="lp-closing-sub">
              Empieza con el AI Brief Builder (15 minutos, 100{'\u00A0'}% EU-ZDR) y recibe tu pliego
              estructurado listo para licitación privada.
            </p>
            <div className="lp-closing-actions">
              <Link id="cta-footer-brief" href="/brief-builder" className="lp-btn-sage-dark">
                Estructurar mi Reto
                <IconArrowRight />
              </Link>
              <Link id="cta-footer-calc" href="/calculadora-precios" className="lp-btn-ghost-dark">
                Calcular Presupuesto ERP
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
