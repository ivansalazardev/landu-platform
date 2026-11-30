'use client';

import Link from 'next/link';
import React, { useRef, useState } from 'react';
import { Alert, Badge, Button, RubricBar, SpecList, Tabs } from '@/components/ui';
import { IconArrowRight } from './LandingIcons';

interface ShortlistPreviewItem {
  id: 'alfa' | 'beta' | 'gamma';
  rank: string;
  alias: string;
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
    alias: 'Boutique A · Bilbao',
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
    alias: 'Boutique B · Madrid',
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
    alias: 'Boutique C · Barcelona',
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

export function HeroInteractive() {
  const [audience, setAudience] = useState<'empresas' | 'proveedores'>('empresas');
  const [selectedFinalistId, setSelectedFinalistId] = useState<'alfa' | 'beta' | 'gamma'>('alfa');
  const shortlistTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedFinalist =
    TOP3_SHORTLIST.find((item) => item.id === selectedFinalistId) ?? TOP3_SHORTLIST[0]!;

  function handleShortlistKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TOP3_SHORTLIST.length;
    else if (e.key === 'ArrowLeft')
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
    <section className="lp-band-hero">
      <div className="container">
        <div className="lp-hero-grid">
          <div className="lp-hero-copy">
            <div>
              <Tabs
                ariaLabel="Perfil de visitante"
                idPrefix="audience-tab"
                controlsPrefix="audience-panel"
                value={audience}
                onChange={setAudience}
                options={[
                  { value: 'empresas', label: 'Para Empresas (2–50\u00A0M€)' },
                  { value: 'proveedores', label: 'Para Boutiques Tech (5–30\u00A0ing.)' },
                ]}
              />
            </div>

            {audience === 'empresas' ? (
              <div
                id="audience-panel-empresas"
                role="tabpanel"
                aria-labelledby="audience-tab-empresas"
                className="lp-hero-copy"
              >
                <span className="kicker">
                  Tu CTO externo de automatización e IA industrial · España y UE
                </span>
                <h1 className="lp-hero-title">
                  IA e ingeniería industrial sin riesgo. Top 3 auditado en 5 días hábiles.
                </h1>
                <p className="lp-hero-lead">
                  Landu transforma un problema operativo difuso en exactamente{' '}
                  <strong>3 propuestas técnicas comparables a precio cerrado</strong>, auditadas bajo
                  rúbrica de 100 puntos y protegidas en <strong>Escrow SEPA (20/40/30/10)</strong>{' '}
                  con mediación técnica en 72{'\u00A0'}h.
                </p>
                <div className="lp-hero-actions">
                  <Button
                    id="cta-hero-brief-builder"
                    variant="primary"
                    size="lg"
                    href="/brief-builder"
                  >
                    Lanzar AI Brief Builder
                    <IconArrowRight />
                  </Button>
                  <Button id="cta-hero-top3" variant="outline" size="lg" href="/challenges">
                    Ver Comparador Top 3
                  </Button>
                </div>
                <div className="lp-hero-proof">
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">5 días hábiles</span>
                    <span className="lp-stat-label">Del reto al Top 3 cerrado</span>
                    <span className="lp-stat-sub">9 bloques obligatorios homogéneos</span>
                  </div>
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">20/40/30/10</span>
                    <span className="lp-stat-label">Custodia Escrow SEPA</span>
                    <span className="lp-stat-sub">Pago solo contra hitos binarios</span>
                  </div>
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">300{'\u00A0'}€</span>
                    <span className="lp-stat-label">Depósito 100{'\u00A0'}% deducible</span>
                    <span className="lp-stat-sub">Reembolso en 24{'\u00A0'}h si &lt; 3 ofertas</span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                id="audience-panel-proveedores"
                role="tabpanel"
                aria-labelledby="audience-tab-proveedores"
                className="lp-hero-copy"
              >
                <span className="kicker">
                  Oferta Founding Partner · Máx. 30 Boutiques Verificadas en España
                </span>
                <h1 className="lp-hero-title">
                  Cero preventa fría. Retos de 15k–45k{'\u00A0'}€ con pliego técnico y Escrow
                  activo.
                </h1>
                <p className="lp-hero-lead">
                  Recibe pliegos estructurados sin ambigüedad y con presupuesto real validado (
                  <strong>Pain Score ≥ 13/20</strong>). Compite por invitación frente a solo 3–5
                  boutiques pares y cobra en <strong>5 días hábiles</strong> por silencio positivo
                  legal.
                </p>
                <div className="lp-hero-actions">
                  <Button
                    id="cta-hero-founding-partner"
                    variant="primary"
                    size="lg"
                    href="#founding-partner"
                  >
                    Solicitar Plaza Founding Partner
                    <IconArrowRight />
                  </Button>
                  <Button id="cta-hero-provider-portal" variant="outline" size="lg" href="/provider">
                    Explorar Portal Proveedor
                  </Button>
                </div>
                <div className="lp-hero-proof">
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">0{'\u00A0'}€/mes</span>
                    <span className="lp-stat-label">Cuota Año 1 Fundadores</span>
                    <span className="lp-stat-sub">Sin pagar jamás por leads</span>
                  </div>
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">10{'\u00A0'}% + IVA</span>
                    <span className="lp-stat-label">Solo sobre éxito liquidado</span>
                    <span className="lp-stat-sub">Descontado al cobrar cada hito</span>
                  </div>
                  <div className="lp-stat-item">
                    <span className="lp-stat-val">5 días hábiles</span>
                    <span className="lp-stat-label">Silencio positivo SEPA</span>
                    <span className="lp-stat-sub">Cero impagos ni validación eterna</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* HERO RIGHT PANEL: LIVE TOP 3 AUDIT DOSSIER OR FOUNDING PARTNER SPEC */}
          {audience === 'empresas' ? (
            <aside className="lp-dossier" aria-label="Ejemplo real de Dossier Top 3 Auditado">
              <div className="lp-dossier-head">
                <div className="lp-dossier-id">
                  <span className="lp-dossier-code">
                    RET-2026-0418 · PAIN SCORE 18/20 · EU-ZDR
                  </span>
                  <h2 className="lp-dossier-title">OCR Albaranes PDF → SAP Business One</h2>
                </div>
                <Badge tone="forest" mono>
                  TOP 3 AUDITADO
                </Badge>
              </div>

              <div className="lp-dossier-body">
                <div className="lp-shortlist-tabs" role="tablist" aria-label="Finalistas Top 3">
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
                        className={`lp-shortlist-tab ${isActive ? 'active' : ''}`}
                        onClick={() => setSelectedFinalistId(item.id)}
                        onKeyDown={(e) => handleShortlistKeyDown(e, index)}
                      >
                        <span className="lp-shortlist-rank">{item.rank}</span>
                        <span className="lp-shortlist-score">
                          {item.score.toFixed(1).replace('.', ',')}/100
                        </span>
                        <span className="lp-shortlist-price">
                          {item.priceEur.toLocaleString('es-ES')}{'\u00A0'}€ · {item.weeks} sem.
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div
                  id={`shortlist-panel-${selectedFinalist.id}`}
                  role="tabpanel"
                  aria-labelledby={`shortlist-tab-${selectedFinalist.id}`}
                  aria-live="polite"
                  className="lp-dossier-panel"
                >
                  <div className="lp-dossier-metrics">
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Boutique (Ciega)</span>
                      <span className="lp-mini-metric-val">{selectedFinalist.alias}</span>
                    </div>
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Equipo / Fiabilidad</span>
                      <span className="lp-mini-metric-val">{selectedFinalist.ersLabel}</span>
                    </div>
                    <div className="lp-mini-metric">
                      <span className="lp-mini-metric-label">Paridad Tarifaria</span>
                      <span className="lp-mini-metric-val lp-mini-metric-val-sage">
                        {selectedFinalist.parityStatus}
                      </span>
                    </div>
                  </div>

                  <RubricBar breakdown={selectedFinalist.breakdown} compact />

                  <div className="lp-honest-risk">
                    <strong>Riesgo honesto a vigilar · Cláusula Hito 1</strong>
                    {selectedFinalist.honestRisk}
                  </div>
                </div>
              </div>

              <div className="lp-dossier-foot">
                <span className="font-mono">
                  {selectedFinalist.seniorRatio} · RC ≥ 300.000{'\u00A0'}€ · HITL Verificado
                </span>
                <Link href="/challenges" className="lp-dossier-link">
                  Abrir comparador completo
                  <IconArrowRight />
                </Link>
              </div>
            </aside>
          ) : (
            <aside className="lp-dossier" aria-label="Estándar de admisión Founding Partner">
              <div className="lp-dossier-head">
                <div className="lp-dossier-id">
                  <span className="lp-dossier-code">ADMISIÓN POR AUDITORÍA · ESPAÑA</span>
                  <h2 className="lp-dossier-title">Criterios de Boutiques Fundadoras</h2>
                </div>
                <Badge tone="ink" mono>
                  PLAZAS: 30
                </Badge>
              </div>
              <div className="lp-dossier-body">
                <SpecList
                  items={[
                    { label: 'Tamaño de boutique', value: '6 a 30 profesionales técnicos' },
                    { label: 'Invitadas por reto', value: 'Solo 4–6 boutiques → Top 3 final' },
                    {
                      label: 'Filtro anti-curiosos',
                      value: 'Pain Score ≥ 13/20 + Depósito 300\u00A0€',
                    },
                    {
                      label: 'Paridad tarifaria',
                      value: 'Detector automático > +5\u00A0% tarifa base',
                    },
                    { label: 'Seguro obligatorio', value: 'RC Profesional TIC ≥ 300.000\u00A0€' },
                    { label: 'Alta financiera', value: 'KYB Escrow SEPA antes del 1.er SOW' },
                  ]}
                />
                <Alert tone="forest" title="Feedback anonimizado por cuartil y Boost anti-burnout">
                  Si no resultas adjudicataria, recibes tu posición exacta por cuartil en la rúbrica
                  de 100 pts y prioridad algorítmica en la siguiente invitación compatible.
                </Alert>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
