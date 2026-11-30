import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { Badge, Button, LanduLogo } from '@/components/ui';
import { EscrowSimulator } from './EscrowSimulator';
import { FoundingPartnerForm } from './FoundingPartnerForm';
import { HeroInteractive } from './HeroInteractive';
import { IconArrowRight, IconCheck, IconMinus, IconShield } from './LandingIcons';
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

const ECOSYSTEM_TRUST = [
  'SAP Business One',
  'Microsoft Business Central',
  'Odoo Enterprise',
  'Sage 200',
  'GDPR · EU-ZDR Frankfurt',
  'eIDAS + VeriFactu',
];

const USE_CASES = [
  {
    erp: 'SAP Business One',
    title: 'Lectura OCR de albaranes y pedidos PDF con volcado automático',
    budget: '22.000\u00A0€ – 32.000\u00A0€',
    duration: '7 semanas',
    kpi: 'KPI binario: ≥ 97,5\u00A0% lectura sin intervención manual',
  },
  {
    erp: 'Microsoft Business Central',
    title: 'Conciliación bancaria, facturas proveedor y alertas de tesorería',
    budget: '18.000\u00A0€ – 28.000\u00A0€',
    duration: '6 semanas',
    kpi: 'KPI binario: −28\u00A0h/semana en cierre contable mensual',
  },
  {
    erp: 'Odoo Enterprise',
    title: 'Previsión de demanda y reposición multi-almacén con modelos tabulares',
    budget: '26.000\u00A0€ – 42.000\u00A0€',
    duration: '9 semanas',
    kpi: 'KPI binario: MAPE < 8,5\u00A0% sobre 1.200 SKUs activos',
  },
];

const PROTOCOL_STEPS = [
  {
    num: 'FASE 01',
    sla: '15 MIN',
    title: 'AI Brief Builder (EU-ZDR)',
    desc: '4 bloques y 12 preguntas guiadas sin jerga. Genera un pliego comparable con Pain Score (0–20) y activa Hito 1 Discovery si la API del ERP no está confirmada.',
    meta: 'PII sanitizado · Frankfurt',
  },
  {
    num: 'FASE 02',
    sla: '4–6 BOUTIQUES',
    title: 'Licitación Privada Ciega',
    desc: 'Matching por conectores ERP y capacidad trimestral real. Tablón Q&A anónimo con filtro DLP anti-fuga para que todas las boutiques coticen en igualdad.',
    meta: 'Depósito 300\u00A0€ reembolsable',
  },
  {
    num: 'FASE 03',
    sla: '5 DÍAS HÁBILES',
    title: 'Auditoría Híbrida Top 3',
    desc: 'Filtros técnicos deterministas, control de paridad tarifaria, evaluación ciega sobre los 9 bloques y validación humana experta (HITL) con riesgo honesto.',
    meta: 'Rúbrica 100 pts auditable',
  },
  {
    num: 'FASE 04',
    sla: '20/40/30/10',
    title: 'SOW eIDAS + Escrow SEPA',
    desc: 'Contrato bilateral con huella criptográfica SHA-256, vIBAN segregado, silencio positivo legal de 5 días hábiles y mediación técnica vinculante en menos de 72\u00A0h.',
    meta: 'Partida doble · VeriFactu',
  },
];

export default function MarketingHomePage() {
  return (
    <main id="main-content" className="lp-root">
      {/* 1. HERO — EDITORIAL ARCHITECTURAL SPLIT + INTERACTIVE TOP 3 DOSSIER (Client Island) */}
      <HeroInteractive />

      {/* 2. ERP & EUROPEAN COMPLIANCE TRUST BAR (RSC) */}
      <section className="lp-trust-strip" aria-label="Ecosistemas ERP y garantías europeas">
        <div className="container lp-trust-inner">
          <span className="lp-trust-label">Integración ERP y cumplimiento UE</span>
          <div className="lp-trust-items">
            {ECOSYSTEM_TRUST.map((label) => (
              <span key={label} className="lp-trust-item">
                <span className="lp-trust-dot" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. POSITIONING SPLIT — QUÉ ES LANDU VS. QUÉ NO ES (RSC) */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Posicionamiento Fiduciario</span>
            <h2 className="display-h2">
              Ni directorio freelance de subasta ni consultora de horas abiertas
            </h2>
            <p className="lead">
              El nombre <strong>Landu</strong> proviene del euskera <em>labrar</em>: trabajamos la
              ambigüedad operativa en bruto hasta convertirla en un contrato técnico verificable
              antes de mover un solo euro.
            </p>
          </div>

          <div className="lp-compare-grid">
            <div className="lp-compare-col lp-compare-col-old">
              <div className="lp-compare-head">
                <span className="kicker lp-kicker-muted">Compra B2B Tradicional</span>
                <Badge tone="neutral">Asimetría y riesgo</Badge>
              </div>
              <h3 className="display-h3">Lo que Landu elimina del proceso</h3>
              <ul className="lp-compare-list">
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-muted" aria-hidden="true">
                    <IconMinus className="lp-icon-x" />
                  </span>
                  <span>
                    <strong>20 PDFs incomparables</strong> con alcances ambiguos, letra pequeña y
                    sobrecostes imprevistos tras la firma.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-muted" aria-hidden="true">
                    <IconMinus className="lp-icon-x" />
                  </span>
                  <span>
                    <strong>Subasta al precio más bajo</strong> en portales freelance sin seguro RC
                    ni responsabilidad sobre el código entregado.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-muted" aria-hidden="true">
                    <IconMinus className="lp-icon-x" />
                  </span>
                  <span>
                    <strong>Efecto bait-and-switch</strong>: vende el socio senior y ejecuta un
                    perfil junior facturando horas sin entregas binarias.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-muted" aria-hidden="true">
                    <IconMinus className="lp-icon-x" />
                  </span>
                  <span>
                    <strong>Fuga de datos corporativos</strong> en herramientas IA sin residencia UE
                    ni acuerdos Zero Data Retention.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lp-compare-col lp-compare-col-landu">
              <div className="lp-compare-head">
                <span className="kicker">El Estándar Landu</span>
                <Badge tone="forest">Árbitro técnico-financiero</Badge>
              </div>
              <h3 className="display-h3">Ingeniería verificable y reglas simétricas</h3>
              <ul className="lp-compare-list">
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-sage" aria-hidden="true">
                    <IconCheck className="lp-icon-check" />
                  </span>
                  <span>
                    <strong>Exactamente 3 propuestas homogéneas</strong> (9 bloques obligatorios a
                    precio cerrado) con paridad tarifaria auditada.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-sage" aria-hidden="true">
                    <IconCheck className="lp-icon-check" />
                  </span>
                  <span>
                    <strong>Rúbrica matemática auditable de 100 puntos</strong> con evaluación ciega
                    UE y validación humana experta (HITL).
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-sage" aria-hidden="true">
                    <IconCheck className="lp-icon-check" />
                  </span>
                  <span>
                    <strong>Custodia Escrow SEPA (20/40/30/10)</strong> con cláusula Hito 1
                    Discovery si la API del ERP no está confirmada.
                  </span>
                </li>
                <li className="lp-compare-row">
                  <span className="lp-icon-well lp-icon-well-sage" aria-hidden="true">
                    <IconCheck className="lp-icon-check" />
                  </span>
                  <span>
                    <strong>100{'\u00A0'}% residencia UE (Frankfurt) y ZDR</strong>: cero PII
                    enviado a LLMs y póliza RC TIC obligatoria ≥ 300.000{'\u00A0'}€.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EDITORIAL EUROPEAN ART DIRECTION + INDUSTRIAL USE CASES (RSC) */}
      <section className="lp-band">
        <div className="container">
          <div className="lp-section-head-row">
            <div className="lp-section-head lp-section-head-flush">
              <span className="kicker">Vertical de Lanzamiento · Mid-Market Europeo</span>
              <h2 className="display-h2">
                Automatización conectada a tu ERP, medida en horas ahorradas
              </h2>
              <p className="lead">
                Diseñado para Dirección General, Operaciones y Finanzas en empresas de{' '}
                <span className="font-mono">2–50{'\u00A0'}M€</span> (industria, distribución,
                logística y servicios técnicos) con tickets cerrados de{' '}
                <span className="font-mono">15.000{'\u00A0'}€ – 45.000{'\u00A0'}€</span>.
              </p>
            </div>
            <Button variant="outline" href="/calculadora-precios">
              Abrir Calculadora de Benchmarks
              <IconArrowRight />
            </Button>
          </div>

          <div className="lp-editorial-grid">
            <figure className="lp-photo-frame lp-photo-frame-reset">
              <div className="lp-photo-wrap">
                <img
                  src="/images/landu-industrial-ops.jpg"
                  alt="Dirección de Operaciones e ingeniería revisando especificaciones técnicas de integración ERP junto a planta industrial europea"
                  width={1280}
                  height={714}
                  loading="lazy"
                  decoding="async"
                  className="lp-photo-img"
                />
              </div>
              <figcaption className="lp-photo-caption">
                <span className="lp-photo-caption-text">
                  Ingeniería europea aplicada a operaciones reales. Sin promesas genéricas ni
                  consultoría interminable.
                </span>
                <Badge tone="neutral" mono>
                  20–250 EMPLEADOS · UE
                </Badge>
              </figcaption>
            </figure>

            <div className="lp-usecases-stack">
              {USE_CASES.map((uc) => (
                <article key={uc.erp} className="lp-usecase-card">
                  <div className="lp-usecase-top">
                    <Badge tone="forest" mono>
                      {uc.erp}
                    </Badge>
                    <span className="font-mono lp-usecase-budget">{uc.budget}</span>
                  </div>
                  <h3 className="display-h3 lp-usecase-title">{uc.title}</h3>
                  <div className="lp-usecase-meta">
                    <span>Plazo: {uc.duration}</span>
                    <span className="lp-usecase-kpi">{uc.kpi}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. 4-STAGE STANDARDIZED PROTOCOL (RSC) */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Protocolo Estandarizado de Principio a Fin</span>
            <h2 className="display-h2">De cuello de botella difuso a producción en 4 fases</h2>
            <p className="lead">
              Ninguna boutique presupuesta a ciegas y ninguna empresa firma sin conocer los riesgos
              técnicos y los criterios binarios de aceptación de cada hito.
            </p>
          </div>

          <ol className="lp-steps-grid">
            {PROTOCOL_STEPS.map((step) => (
              <li key={step.num} className="lp-step-card">
                <div className="lp-step-num">
                  <span className="lp-step-badge">{step.num}</span>
                  <span className="lp-step-sla">{step.sla}</span>
                </div>
                <h3 className="lp-step-title">{step.title}</h3>
                <p className="lp-step-desc">{step.desc}</p>
                <div className="lp-step-pill">{step.meta}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6. OBSIDIAN ARCHITECTURAL BAND — INTERACTIVE SEPA ESCROW & LEDGER (Client Island) */}
      <EscrowSimulator />

      {/* 7. SYMMETRIC ECONOMICS & FIDUCIARY GUARANTEES (RSC) */}
      <section className="lp-band lp-band-white">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Transparencia Económica Simétrica</span>
            <h2 className="display-h2">Reglas explícitas antes de iniciar tu licitación</h2>
            <p className="lead">
              Protegemos por igual el capital de la empresa cliente y el tiempo de ingeniería senior
              de cada boutique verificada.
            </p>
          </div>

          <div className="lp-rules-grid">
            <div className="lp-rule-card lp-rule-card-petrol">
              <div className="lp-rule-head">
                <span className="lp-rule-figure">300{'\u00A0'}€</span>
                <span className="lp-rule-icon-well" aria-hidden="true">
                  <IconShield color="var(--accent-petrol)" />
                </span>
              </div>
              <h3 className="display-h3">Depósito anti-curiosos 100{'\u00A0'}% reembolsable</h3>
              <p className="lp-rule-desc">
                Se descuenta íntegramente del Hito 1 al adjudicar tu proyecto. Si Landu no entrega 3
                propuestas auditadas en 5 días hábiles, se reembolsa automáticamente en 24{'\u00A0'}h.
              </p>
            </div>

            <div className="lp-rule-card lp-rule-card-sage">
              <div className="lp-rule-head">
                <span className="lp-rule-figure">10{'\u00A0'}% + IVA</span>
                <span className="lp-rule-icon-well" aria-hidden="true">
                  <IconShield color="var(--accent-sage-ink)" />
                </span>
              </div>
              <h3 className="display-h3">Comisión solo sobre éxito liquidado</h3>
              <p className="lp-rule-desc">
                <span className="font-mono">0{'\u00A0'}€</span> de licencia para la empresa y{' '}
                <span className="font-mono">0{'\u00A0'}€/mes</span> Año 1 para boutiques
                fundadoras. La comisión se factura en VeriFactu únicamente al aprobarse cada hito.
              </p>
            </div>

            <div className="lp-rule-card lp-rule-card-ink">
              <div className="lp-rule-head">
                <span className="lp-rule-figure">EU-ZDR</span>
                <span className="lp-rule-icon-well" aria-hidden="true">
                  <IconShield color="var(--ink-primary)" />
                </span>
              </div>
              <h3 className="display-h3">Privacidad europea y cobertura RC ≥ 300k{'\u00A0'}€</h3>
              <p className="lp-rule-desc">
                Sanitización automática de PII antes de cualquier evaluación IA (Frankfurt{' '}
                <span className="font-mono">eu-central-1</span>), cláusula de no elusión 18 meses y
                seguro RC TIC verificado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FOUNDING PARTNER APPLICATION (#founding-partner) (RSC + Client Form Island) */}
      <section id="founding-partner" className="lp-band">
        <div className="container">
          <div className="lp-section-head">
            <span className="kicker">Lado Oferta · Convocatoria Fundadora España</span>
            <h2 className="display-h2">Solicitud de admisión Founding Partner</h2>
            <p className="lead">
              Buscamos boutiques de automatización, integraciones ERP e IA aplicada con alto ratio
              senior y entregas demostrables en producción.
            </p>
          </div>

          <div className="lp-fp-grid">
            <aside className="lp-fp-sidebar">
              <div className="lp-fp-head">
                <span className="lp-kicker-dark">Condiciones Fundadoras</span>
                <span className="lp-dark-badge-sage">30 PLAZAS</span>
              </div>
              <h3 className="lp-fp-heading">
                Trabaja solo con clientes B2B cualificados y cobro asegurado
              </h3>
              <ul className="lp-fp-checklist">
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong className="lp-fp-strong">0{'\u00A0'}€/mes durante el Año 1</strong> y
                    comisión exclusiva de éxito del{' '}
                    <span className="font-mono">10{'\u00A0'}% + IVA</span>.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong className="lp-fp-strong">Pliegos cerrados sin ruido</strong> (Pain Score
                    ≥ 13/20) y competencia acotada a 4–6 boutiques invitadas.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong className="lp-fp-strong">Liquidación SEPA protegida</strong> con
                    silencio positivo legal a los 5 días hábiles tras entregar cada hito.
                  </span>
                </li>
                <li>
                  <IconCheck className="lp-icon-check" />
                  <span>
                    <strong className="lp-fp-strong">Auditoría rápida en ≤ 48{'\u00A0'}h</strong>:
                    verificación telefónica de 2 referencias reales y alta KYB Escrow.
                  </span>
                </li>
              </ul>
              <div className="lp-fp-meta">
                REQUISITOS: 6–30 ING. · RC TIC ≥ 300.000{'\u00A0'}€ · PARIDAD TARIFARIA
              </div>
            </aside>

            <FoundingPartnerForm />
          </div>
        </div>
      </section>

      {/* 9. FINAL FIDUCIARY CLOSING CTA (OBSIDIAN ARCHITECTURAL FRAME, RSC) */}
      <section className="lp-band lp-band-white lp-band-closing">
        <div className="container">
          <div className="lp-cta-box">
            <div className="lp-cta-copy">
              <LanduLogo size="md" tone="dark" showTagline />
              <h2 className="lp-h2-dark">
                Convierte un cuello de botella operativo en 3 propuestas auditadas esta semana.
              </h2>
              <p className="lp-lead-dark lp-cta-lead">
                Empieza con el AI Brief Builder (15 minutos, 100{'\u00A0'}% EU-ZDR) y recibe tu
                pliego técnico estructurado listo para licitación privada.
              </p>
            </div>
            <div className="lp-cta-actions">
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
