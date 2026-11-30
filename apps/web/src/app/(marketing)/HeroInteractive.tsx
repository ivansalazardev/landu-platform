'use client';

import Link from 'next/link';
import React, { useRef, useState } from 'react';
import { Button, RubricBar } from '@/components/ui';
import { IconArrowRight, IconCheck } from './LandingIcons';

interface ShortlistPreviewItem {
  id: 'alfa' | 'beta' | 'gamma';
  rank: string;
  alias: string;
  city: string;
  score: number;
  priceEur: number;
  weeks: number;
  seniorRatio: string;
  ersLabel: string;
  parityStatus: string;
  honestRisk: string;
  breakdown: {
    technicalFit: number;
    bayesianHistory: number;
    netViability: number;
    clarityAndRisk: number;
  };
}

const TOP3_SHORTLIST: ShortlistPreviewItem[] = [
  {
    id: 'alfa',
    rank: 'TOP #1',
    alias: 'Boutique A',
    city: 'Bilbao',
    score: 91.4,
    priceEur: 26_000,
    weeks: 7,
    seniorRatio: '78\u00A0% senior',
    ersLabel: 'ERS 94/100',
    parityStatus: '+1,8\u00A0% paridad OK',
    honestRisk:
      'Latencia del Service Layer de SAP Business One en picos de cierre mensual; mitigado con cola asíncrona y Hito 1 Discovery.',
    breakdown: {
      technicalFit: 33.2,
      bayesianHistory: 22.8,
      netViability: 22.1,
      clarityAndRisk: 13.3,
    },
  },
  {
    id: 'beta',
    rank: 'TOP #2',
    alias: 'Boutique B',
    city: 'Madrid',
    score: 87.2,
    priceEur: 24_500,
    weeks: 8,
    seniorRatio: '65\u00A0% senior',
    ersLabel: 'ERS 88/100',
    parityStatus: '+0,5\u00A0% paridad OK',
    honestRisk:
      'Menor experiencia con albaranes escaneados a baja resolución; requiere muestra de 150 PDFs reales antes de congelar KPI.',
    breakdown: {
      technicalFit: 31.0,
      bayesianHistory: 20.5,
      netViability: 23.0,
      clarityAndRisk: 12.7,
    },
  },
  {
    id: 'gamma',
    rank: 'TOP #3',
    alias: 'Boutique C',
    city: 'Barcelona',
    score: 84.8,
    priceEur: 29_200,
    weeks: 6,
    seniorRatio: '82\u00A0% senior',
    ersLabel: 'ERS 91/100',
    parityStatus: '+4,2\u00A0% paridad OK',
    honestRisk:
      'Plazo más agresivo (6 semanas) condicionado a disponibilidad de credenciales VPN del ERP en los primeros 3 días hábiles.',
    breakdown: {
      technicalFit: 32.1,
      bayesianHistory: 21.4,
      netViability: 19.2,
      clarityAndRisk: 12.1,
    },
  },
];

const PARTNER_CRITERIA = [
  { label: 'Tamaño de boutique', value: '6 a 30 ingenieros técnicos' },
  { label: 'Competencia por reto', value: '4–6 invitadas → Top 3 final' },
  { label: 'Filtro anti-curiosos', value: 'Pain Score ≥ 13/20 + Depósito 300\u00A0€' },
  { label: 'Paridad tarifaria', value: 'Control automático > +5\u00A0% tarifa base' },
  { label: 'Seguro obligatorio', value: 'RC Profesional TIC ≥ 300.000\u00A0€' },
  { label: 'Alta financiera', value: 'KYB Escrow SEPA antes del 1.er SOW' },
];

export function HeroInteractive() {
  const [audience, setAudience] = useState<'empresas' | 'proveedores'>('empresas');
  const [selectedFinalistId, setSelectedFinalistId] = useState<'alfa' | 'beta' | 'gamma'>('alfa');
  const audienceTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const shortlistTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedFinalist =
    TOP3_SHORTLIST.find((item) => item.id === selectedFinalistId) ?? TOP3_SHORTLIST[0]!;

  function handleAudienceKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const order: Array<'empresas' | 'proveedores'> = ['empresas', 'proveedores'];
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') nextIndex = (index + 1) % order.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = 1;

    if (nextIndex !== null) {
      e.preventDefault();
      setAudience(order[nextIndex]!);
      audienceTabRefs.current[nextIndex]?.focus();
    }
  }

  function handleShortlistKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      nextIndex = (index + 1) % TOP3_SHORTLIST.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      nextIndex = (index - 1 + TOP3_SHORTLIST.length) % TOP3_SHORTLIST.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TOP3_SHORTLIST.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const target = TOP3_SHORTLIST[nextIndex];
      if (target) {
        setSelectedFinalistId(target.id);
        shortlistTabRefs.current[nextIndex]?.focus();
      }
    }
  }

  return (
    <section className="lp-hero">
      <div className="container">
        {/* Centered Editorial Opening */}
        <div className="lp-hero-intro">
          <div className="lp-audience-switch" role="tablist" aria-label="Perfil de visitante">
            {(
              [
                { value: 'empresas', label: 'Para Empresas (2–50\u00A0M€)' },
                { value: 'proveedores', label: 'Para Boutiques Tech (5–30\u00A0ing.)' },
              ] as const
            ).map((opt, idx) => {
              const active = audience === opt.value;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    audienceTabRefs.current[idx] = el;
                  }}
                  id={`audience-tab-${opt.value}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`audience-panel-${opt.value}`}
                  tabIndex={active ? 0 : -1}
                  className={`lp-audience-btn ${active ? 'active' : ''}`}
                  onClick={() => setAudience(opt.value)}
                  onKeyDown={(e) => handleAudienceKeyDown(e, idx)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {audience === 'empresas' ? (
            <div
              id="audience-panel-empresas"
              role="tabpanel"
              aria-labelledby="audience-tab-empresas"
              className="lp-hero-copy"
            >
              <h1 className="lp-hero-h1">
                IA industrial auditada.
                <br />
                <span className="lp-hero-h1-accent">
                  Top 3 a precio cerrado en 5{'\u00A0'}días.
                </span>
              </h1>
              <p className="lp-hero-sub">
                Transforma un cuello de botella operativo en exactamente{' '}
                <strong>3 propuestas técnicas comparables</strong>, evaluadas sobre 100 puntos y
                protegidas en Escrow SEPA por 4 hitos.
              </p>
              <div className="lp-hero-ctas">
                <Button
                  id="cta-hero-brief-builder"
                  variant="primary"
                  size="lg"
                  href="/brief-builder"
                  className="lp-cta-main"
                >
                  Lanzar AI Brief Builder
                  <IconArrowRight />
                </Button>
                <Button
                  id="cta-hero-top3"
                  variant="outline"
                  size="lg"
                  href="/challenges"
                  className="lp-cta-secondary"
                >
                  Ver Comparador Top 3
                </Button>
              </div>
              <p className="lp-hero-reassurance">
                <span>Depósito 300{'\u00A0'}€ deducible en Hito 1</span>
                <span aria-hidden="true">·</span>
                <span>Reembolso en 24{'\u00A0'}h si &lt; 3 ofertas</span>
                <span aria-hidden="true">·</span>
                <span>100{'\u00A0'}% EU-ZDR Frankfurt</span>
              </p>
            </div>
          ) : (
            <div
              id="audience-panel-proveedores"
              role="tabpanel"
              aria-labelledby="audience-tab-proveedores"
              className="lp-hero-copy"
            >
              <h1 className="lp-hero-h1">
                Cero preventa fría.
                <br />
                <span className="lp-hero-h1-accent">
                  Retos de 15k–45k{'\u00A0'}€ con Escrow activo.
                </span>
              </h1>
              <p className="lp-hero-sub">
                Recibe pliegos sin ambigüedad con presupuesto validado, compite por invitación
                frente a 3–5 boutiques pares y cobra en{' '}
                <strong>5 días hábiles por silencio positivo</strong>.
              </p>
              <div className="lp-hero-ctas">
                <Button
                  id="cta-hero-founding-partner"
                  variant="primary"
                  size="lg"
                  href="#founding-partner"
                  className="lp-cta-main"
                >
                  Solicitar Plaza Founding Partner
                  <IconArrowRight />
                </Button>
                <Button
                  id="cta-hero-provider-portal"
                  variant="outline"
                  size="lg"
                  href="/provider"
                  className="lp-cta-secondary"
                >
                  Explorar Portal Proveedor
                </Button>
              </div>
              <p className="lp-hero-reassurance">
                <span>0{'\u00A0'}€/mes Año 1 Fundadores</span>
                <span aria-hidden="true">·</span>
                <span>10{'\u00A0'}% + IVA solo sobre éxito</span>
                <span aria-hidden="true">·</span>
                <span>Máx. 30 boutiques en España</span>
              </p>
            </div>
          )}
        </div>

        {/* Wide Floating Interactive Product Stage */}
        <div className="lp-stage-shell">
          {audience === 'empresas' ? (
            <aside className="lp-stage" aria-label="Ejemplo real de Dossier Top 3 Auditado">
              <div className="lp-stage-chrome">
                <div className="lp-stage-title-group">
                  <span className="lp-stage-id">RET-2026-0418</span>
                  <span className="lp-stage-sep" aria-hidden="true">
                    /
                  </span>
                  <h2 className="lp-stage-title">OCR Albaranes PDF → SAP Business One</h2>
                </div>
                <div className="lp-stage-status">
                  <span className="lp-stage-pill-muted">Pain Score 18/20</span>
                  <span className="lp-stage-pill-sage">Top 3 Auditado</span>
                </div>
              </div>

              <div className="lp-stage-workspace">
                {/* Left Finalist Selector Rail */}
                <div className="lp-stage-rail" role="tablist" aria-label="Finalistas Top 3">
                  <span className="lp-stage-rail-label">Propuestas finalistas</span>
                  {TOP3_SHORTLIST.map((item, index) => {
                    const isActive = item.id === selectedFinalist.id;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          shortlistTabRefs.current[index] = el;
                        }}
                        id={`shortlist-tab-${item.id}`}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls={`shortlist-panel-${item.id}`}
                        tabIndex={isActive ? 0 : -1}
                        className={`lp-finalist-row ${isActive ? 'active' : ''}`}
                        onClick={() => setSelectedFinalistId(item.id)}
                        onKeyDown={(e) => handleShortlistKeyDown(e, index)}
                      >
                        <div className="lp-finalist-top">
                          <span className="lp-finalist-rank">{item.rank}</span>
                          <span className="lp-finalist-score">
                            {item.score.toFixed(1).replace('.', ',')}
                            <span className="lp-finalist-score-max">/100</span>
                          </span>
                        </div>
                        <div className="lp-finalist-mid">
                          <span className="lp-finalist-alias">
                            {item.alias} · {item.city}
                          </span>
                        </div>
                        <div className="lp-finalist-meta">
                          <span>{item.priceEur.toLocaleString('es-ES')}{'\u00A0'}€ cerrado</span>
                          <span>{item.weeks} semanas</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Live Audit Workspace */}
                <div
                  id={`shortlist-panel-${selectedFinalist.id}`}
                  role="tabpanel"
                  aria-labelledby={`shortlist-tab-${selectedFinalist.id}`}
                  aria-live="polite"
                  className="lp-stage-detail"
                >
                  <div className="lp-detail-header">
                    <div>
                      <span className="lp-detail-eyebrow">
                        Evaluación ciega · {selectedFinalist.ersLabel}
                      </span>
                      <div className="lp-detail-name">
                        {selectedFinalist.alias} · {selectedFinalist.city}
                      </div>
                    </div>
                    <div className="lp-detail-price-box">
                      <span className="lp-detail-price">
                        {selectedFinalist.priceEur.toLocaleString('es-ES')}{'\u00A0'}€
                      </span>
                      <span className="lp-detail-parity">{selectedFinalist.parityStatus}</span>
                    </div>
                  </div>

                  <div className="lp-detail-rubric">
                    <RubricBar breakdown={selectedFinalist.breakdown} />
                  </div>

                  <div className="lp-detail-risk">
                    <span className="lp-detail-risk-label">
                      Riesgo honesto a vigilar · Cláusula Hito 1
                    </span>
                    <p className="lp-detail-risk-text">{selectedFinalist.honestRisk}</p>
                  </div>

                  <div className="lp-detail-footer">
                    <span className="font-mono lp-detail-specs">
                      {selectedFinalist.seniorRatio} · RC ≥ 300.000{'\u00A0'}€ · HITL Verificado
                    </span>
                    <Link href="/challenges" className="lp-inline-link">
                      Abrir comparador completo
                      <IconArrowRight />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          ) : (
            <aside className="lp-stage" aria-label="Estándar de admisión Founding Partner">
              <div className="lp-stage-chrome">
                <div className="lp-stage-title-group">
                  <span className="lp-stage-id">CONVOCATORIA ESPAÑA</span>
                  <span className="lp-stage-sep" aria-hidden="true">
                    /
                  </span>
                  <h2 className="lp-stage-title">Estándar de Admisión Founding Partner</h2>
                </div>
                <div className="lp-stage-status">
                  <span className="lp-stage-pill-sage">30 Plazas Fundadoras</span>
                </div>
              </div>

              <div className="lp-stage-workspace lp-stage-workspace-partner">
                <div className="lp-partner-highlights">
                  <div className="lp-partner-stat">
                    <span className="lp-partner-stat-num">0{'\u00A0'}€/mes</span>
                    <span className="lp-partner-stat-desc">
                      Cuota de plataforma durante el Año 1. Sin pagos por leads.
                    </span>
                  </div>
                  <div className="lp-partner-stat">
                    <span className="lp-partner-stat-num">5 días</span>
                    <span className="lp-partner-stat-desc">
                      Silencio positivo legal SEPA tras entregar cada hito.
                    </span>
                  </div>
                  <div className="lp-partner-boost">
                    <IconCheck className="lp-icon-check" />
                    <span>
                      Feedback por cuartil y <strong>Boost anti-burnout</strong> en tu siguiente
                      invitación compatible si no resultas adjudicataria.
                    </span>
                  </div>
                </div>

                <div className="lp-partner-specs">
                  <dl className="lp-partner-dl">
                    {PARTNER_CRITERIA.map((item) => (
                      <div key={item.label} className="lp-partner-dl-row">
                        <dt>{item.label}</dt>
                        <dd>{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
