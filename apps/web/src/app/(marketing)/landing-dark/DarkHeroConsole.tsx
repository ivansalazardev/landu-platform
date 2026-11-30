'use client';

import Link from 'next/link';
import React, { useRef, useState } from 'react';
import { IconArrowRight, IconCheck } from '../LandingIcons';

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

const RUBRIC_DIMENSIONS: Array<{
  key: keyof ShortlistPreviewItem['breakdown'];
  label: string;
  max: number;
  color: string;
}> = [
  { key: 'technicalFit', label: 'Adecuación Técnica', max: 35, color: '#2BB594' },
  { key: 'bayesianHistory', label: 'Historial Bayesiano', max: 25, color: '#187A8A' },
  { key: 'netViability', label: 'Viabilidad & Paridad', max: 25, color: '#8FA9B5' },
  { key: 'clarityAndRisk', label: 'Claridad & Riesgos', max: 15, color: '#E09A4B' },
];

const PARTNER_CRITERIA = [
  { label: 'Tamaño de boutique', value: '6 a 30 ingenieros técnicos' },
  { label: 'Competencia por reto', value: '4–6 invitadas → Top 3 final' },
  { label: 'Filtro anti-curiosos', value: 'Pain Score ≥ 13/20 + Depósito 300\u00A0€' },
  { label: 'Paridad tarifaria', value: 'Detector automático > +5\u00A0% tarifa base' },
  { label: 'Seguro obligatorio', value: 'RC Profesional TIC ≥ 300.000\u00A0€' },
  { label: 'Alta financiera', value: 'KYB Escrow SEPA antes del 1.er SOW' },
];

export function DarkHeroConsole() {
  const [audience, setAudience] = useState<'empresas' | 'proveedores'>('empresas');
  const [selectedFinalistId, setSelectedFinalistId] = useState<'alfa' | 'beta' | 'gamma'>('alfa');
  const audienceRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const finalistRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
      audienceRefs.current[nextIndex]?.focus();
    }
  }

  function handleFinalistKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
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
        finalistRefs.current[nextIndex]?.focus();
      }
    }
  }

  return (
    <section className="ld-hero">
      <div className="container">
        <div className="ld-hero-intro">
          <div className="ld-switch" role="tablist" aria-label="Perfil de visitante">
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
                    audienceRefs.current[idx] = el;
                  }}
                  id={`ld-audience-tab-${opt.value}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`ld-audience-panel-${opt.value}`}
                  tabIndex={active ? 0 : -1}
                  className={`ld-switch-btn ${active ? 'active' : ''}`}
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
              id="ld-audience-panel-empresas"
              role="tabpanel"
              aria-labelledby="ld-audience-tab-empresas"
              className="ld-hero-copy"
            >
              <h1 className="ld-hero-h1">
                Ingeniería IA a precio cerrado.
                <br />
                <span className="ld-hero-h1-sage">Top 3 auditado en 5{'\u00A0'}días.</span>
              </h1>
              <p className="ld-hero-sub">
                Del problema operativo al contrato técnico verificable: exactamente{' '}
                <strong>3 propuestas comparables</strong>, rúbrica matemática de 100 puntos y
                custodia Escrow SEPA en 4 hitos.
              </p>
              <div className="ld-hero-ctas">
                <Link href="/brief-builder" className="ld-btn-primary">
                  Lanzar AI Brief Builder
                  <IconArrowRight />
                </Link>
                <Link href="/challenges" className="ld-btn-secondary">
                  Ver Comparador Top 3
                </Link>
              </div>
              <p className="ld-hero-meta font-mono">
                <span>Depósito 300{'\u00A0'}€ deducible</span>
                <span aria-hidden="true">/</span>
                <span>Reembolso 24{'\u00A0'}h si &lt; 3 ofertas</span>
                <span aria-hidden="true">/</span>
                <span>EU-ZDR Frankfurt</span>
              </p>
            </div>
          ) : (
            <div
              id="ld-audience-panel-proveedores"
              role="tabpanel"
              aria-labelledby="ld-audience-tab-proveedores"
              className="ld-hero-copy"
            >
              <h1 className="ld-hero-h1">
                Cero preventa fría.
                <br />
                <span className="ld-hero-h1-sage">
                  Retos de 15k–45k{'\u00A0'}€ con Escrow.
                </span>
              </h1>
              <p className="ld-hero-sub">
                Pliegos sin ambigüedad con presupuesto validado, competencia privada frente a 3–5
                boutiques pares y <strong>cobro en 5 días hábiles</strong> por silencio positivo.
              </p>
              <div className="ld-hero-ctas">
                <Link href="#founding-partner-dark" className="ld-btn-primary">
                  Solicitar Plaza Founding Partner
                  <IconArrowRight />
                </Link>
                <Link href="/provider" className="ld-btn-secondary">
                  Explorar Portal Proveedor
                </Link>
              </div>
              <p className="ld-hero-meta font-mono">
                <span>0{'\u00A0'}€/mes Año 1</span>
                <span aria-hidden="true">/</span>
                <span>10{'\u00A0'}% + IVA solo éxito</span>
                <span aria-hidden="true">/</span>
                <span>Máx. 30 boutiques España</span>
              </p>
            </div>
          )}
        </div>

        {/* Wide Dark Engineering Audit Console */}
        <div className="ld-console-frame">
          <div className="ld-console-seam" aria-hidden="true" />
          {audience === 'empresas' ? (
            <aside className="ld-console" aria-label="Consola interactiva de Dossier Top 3">
              <div className="ld-console-bar">
                <div className="ld-console-bar-left">
                  <span className="font-mono ld-console-code">RET-2026-0418</span>
                  <span className="ld-console-slash" aria-hidden="true">
                    /
                  </span>
                  <h2 className="ld-console-title">OCR Albaranes PDF → SAP Business One</h2>
                </div>
                <div className="ld-console-bar-right">
                  <span className="font-mono ld-chip-muted">PAIN 18/20</span>
                  <span className="font-mono ld-chip-sage">TOP 3 AUDITADO</span>
                </div>
              </div>

              <div className="ld-console-grid">
                <div className="ld-console-rail" role="tablist" aria-label="Finalistas Top 3">
                  <span className="font-mono ld-rail-caption">PROPUESTAS FINALISTAS</span>
                  {TOP3_SHORTLIST.map((item, idx) => {
                    const active = item.id === selectedFinalist.id;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          finalistRefs.current[idx] = el;
                        }}
                        id={`ld-shortlist-tab-${item.id}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-controls={`ld-shortlist-panel-${item.id}`}
                        tabIndex={active ? 0 : -1}
                        className={`ld-rail-item ${active ? 'active' : ''}`}
                        onClick={() => setSelectedFinalistId(item.id)}
                        onKeyDown={(e) => handleFinalistKeyDown(e, idx)}
                      >
                        <div className="ld-rail-top">
                          <span className="font-mono ld-rail-rank">{item.rank}</span>
                          <span className="font-mono ld-rail-score">
                            {item.score.toFixed(1).replace('.', ',')}
                            <span className="ld-rail-score-max">/100</span>
                          </span>
                        </div>
                        <div className="ld-rail-alias">
                          {item.alias} · {item.city}
                        </div>
                        <div className="font-mono ld-rail-meta">
                          <span>{item.priceEur.toLocaleString('es-ES')}{'\u00A0'}€ cerrado</span>
                          <span>{item.weeks} sem.</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div
                  id={`ld-shortlist-panel-${selectedFinalist.id}`}
                  role="tabpanel"
                  aria-labelledby={`ld-shortlist-tab-${selectedFinalist.id}`}
                  aria-live="polite"
                  className="ld-console-detail"
                >
                  <div className="ld-detail-top">
                    <div>
                      <span className="font-mono ld-detail-meta">
                        Evaluación ciega · {selectedFinalist.ersLabel}
                      </span>
                      <div className="ld-detail-title">
                        {selectedFinalist.alias} · {selectedFinalist.city}
                      </div>
                    </div>
                    <div className="ld-detail-price-wrap">
                      <span className="font-mono ld-detail-price">
                        {selectedFinalist.priceEur.toLocaleString('es-ES')}{'\u00A0'}€
                      </span>
                      <span className="font-mono ld-detail-parity">
                        {selectedFinalist.parityStatus}
                      </span>
                    </div>
                  </div>

                  {/* Dark Compositor-Only Rubric Bars */}
                  <div className="ld-rubric-list">
                    {RUBRIC_DIMENSIONS.map((dim) => {
                      const val = selectedFinalist.breakdown[dim.key];
                      const ratio = Math.max(0, Math.min(1, val / dim.max));
                      return (
                        <div key={dim.key} className="ld-rubric-row">
                          <div className="ld-rubric-head">
                            <span className="ld-rubric-label">{dim.label}</span>
                            <span className="font-mono ld-rubric-val">
                              {val.toFixed(1).replace('.', ',')}{' '}
                              <span className="ld-rubric-max">/ {dim.max}</span>
                            </span>
                          </div>
                          <div
                            className="ld-rubric-track"
                            role="progressbar"
                            aria-label={dim.label}
                            aria-valuemin={0}
                            aria-valuemax={dim.max}
                            aria-valuenow={Number(val.toFixed(1))}
                          >
                            <div
                              className="ld-rubric-fill"
                              style={{
                                backgroundColor: dim.color,
                                transform: `scaleX(${ratio})`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="ld-risk-box">
                    <span className="font-mono ld-risk-label">
                      Riesgo honesto · Cláusula Hito 1
                    </span>
                    <p className="ld-risk-text">{selectedFinalist.honestRisk}</p>
                  </div>

                  <div className="ld-detail-foot">
                    <span className="font-mono ld-detail-specs">
                      {selectedFinalist.seniorRatio} · RC ≥ 300.000{'\u00A0'}€ · HITL Verificado
                    </span>
                    <Link href="/challenges" className="ld-link-sage">
                      Abrir comparador completo
                      <IconArrowRight />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          ) : (
            <aside className="ld-console" aria-label="Estándar de admisión Founding Partner">
              <div className="ld-console-bar">
                <div className="ld-console-bar-left">
                  <span className="font-mono ld-console-code">CONVOCATORIA ESPAÑA</span>
                  <span className="ld-console-slash" aria-hidden="true">
                    /
                  </span>
                  <h2 className="ld-console-title">Estándar de Admisión Founding Partner</h2>
                </div>
                <span className="font-mono ld-chip-sage">30 PLAZAS FUNDADORAS</span>
              </div>

              <div className="ld-console-grid">
                <div className="ld-console-rail">
                  <div className="ld-partner-kpi">
                    <span className="font-mono ld-partner-kpi-val">0{'\u00A0'}€/mes</span>
                    <span className="ld-partner-kpi-label">
                      Cuota de plataforma Año 1. Cero pago por leads.
                    </span>
                  </div>
                  <div className="ld-partner-kpi">
                    <span className="font-mono ld-partner-kpi-val">5 días</span>
                    <span className="ld-partner-kpi-label">
                      Silencio positivo SEPA tras entregar cada hito.
                    </span>
                  </div>
                  <div className="ld-partner-note">
                    <IconCheck className="ld-check-sage" />
                    <span>
                      Feedback por cuartil y <strong>Boost anti-burnout</strong> en tu siguiente
                      invitación compatible.
                    </span>
                  </div>
                </div>

                <div className="ld-console-detail">
                  <dl className="ld-spec-dl">
                    {PARTNER_CRITERIA.map((row) => (
                      <div key={row.label} className="ld-spec-dl-row">
                        <dt>{row.label}</dt>
                        <dd>{row.value}</dd>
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
