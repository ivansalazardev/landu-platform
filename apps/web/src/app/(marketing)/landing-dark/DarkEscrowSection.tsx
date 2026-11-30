'use client';

import React, { useState } from 'react';

const BUDGET_PRESETS = [15_000, 26_000, 35_000, 45_000] as const;

const MILESTONE_SPEC = [
  {
    number: 1,
    weightPct: 20,
    title: 'Discovery protector, accesos ERP y arquitectura firmada',
    stateLabel: 'Liquidado 90/10',
    tone: 'sage' as const,
  },
  {
    number: 2,
    weightPct: 40,
    title: 'Núcleo funcional IA / automatización en staging UE',
    stateLabel: 'Revisión 5 días hábiles',
    tone: 'amber' as const,
  },
  {
    number: 3,
    weightPct: 30,
    title: 'Integración E2E, pruebas UAT y validación KPI binario',
    stateLabel: 'Escrow segregado',
    tone: 'neutral' as const,
  },
  {
    number: 4,
    weightPct: 10,
    title: 'Estabilidad 15 días en producción y garantía correctiva',
    stateLabel: 'Cierre y garantía',
    tone: 'neutral' as const,
  },
];

export function DarkEscrowSection() {
  const [simulatedBudget, setSimulatedBudget] = useState<number>(26_000);

  const m1Gross = Math.round(simulatedBudget * 0.2);
  const m1NetAfterDeposit = m1Gross - 300;
  const providerPayout = Math.round(simulatedBudget * 0.9);
  const landuFeeBase = Math.round(simulatedBudget * 0.1);
  const landuFeeVat = Math.round(landuFeeBase * 0.21);

  return (
    <section className="ld-band ld-band-elevated" aria-labelledby="ld-escrow-heading">
      <div className="container">
        <div className="ld-escrow-grid">
          <div className="ld-escrow-copy">
            <span className="font-mono ld-kicker">Custodia financiera SEPA</span>
            <h2 id="ld-escrow-heading" className="ld-h2">
              Pagos liberados contra hitos verificables. Landu jamás toca tus fondos.
            </h2>
            <p className="ld-lead">
              Cada proyecto abre un <strong>vIBAN segregado</strong> en Entidad de Dinero
              Electrónico regulada. Libro mayor inmutable en partida doble, silencio positivo de 5
              días hábiles y mediación vinculante en menos de 72{'\u00A0'}h.
            </p>

            <div className="ld-ledger" aria-label="Resumen de partida doble" aria-live="polite">
              <div className="ld-ledger-head">
                <span>Asiento de liquidación</span>
                <span className="ld-ledger-badge">Partida doble</span>
              </div>
              <div className="ld-ledger-row">
                <span>Depósito deducido en Hito 1</span>
                <span className="ld-ledger-val">−300,00{'\u00A0'}€</span>
              </div>
              <div className="ld-ledger-row">
                <span>Neto a transferir en Hito 1 (20{'\u00A0'}% − 300{'\u00A0'}€)</span>
                <span className="ld-ledger-val">
                  {m1NetAfterDeposit.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="ld-ledger-row">
                <span>Liquidación a boutique (90{'\u00A0'}%)</span>
                <span className="ld-ledger-val">
                  +{providerPayout.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="ld-ledger-row">
                <span>Comisión éxito Landu (10{'\u00A0'}% + IVA)</span>
                <span className="ld-ledger-val">
                  +{landuFeeBase.toLocaleString('es-ES')},00{'\u00A0'}€ (+
                  {landuFeeVat.toLocaleString('es-ES')}{'\u00A0'}€ IVA)
                </span>
              </div>
              <div className="ld-ledger-row ld-ledger-total">
                <span>Balance invariante del libro mayor</span>
                <span>0,00{'\u00A0'}€ · Verificado</span>
              </div>
            </div>
          </div>

          <div className="ld-sim-card">
            <div className="ld-sim-top">
              <div>
                <span className="ld-sim-caption">Presupuesto cerrado</span>
                <div className="font-mono ld-sim-total" aria-live="polite">
                  {simulatedBudget.toLocaleString('es-ES')}{'\u00A0'}€
                </div>
              </div>
              <div className="ld-budget-group" role="group" aria-label="Seleccionar presupuesto">
                {BUDGET_PRESETS.map((amount) => {
                  const active = simulatedBudget === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      aria-pressed={active}
                      className={`ld-budget-btn ${active ? 'active' : ''}`}
                      onClick={() => setSimulatedBudget(amount)}
                    >
                      {(amount / 1000).toFixed(0)}k{'\u00A0'}€
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ld-bar-4" aria-hidden="true">
              <div className="ld-bar-seg-1" />
              <div className="ld-bar-seg-2" />
              <div className="ld-bar-seg-3" />
              <div className="ld-bar-seg-4" />
            </div>

            <ol className="ld-m-list">
              {MILESTONE_SPEC.map((m) => {
                const amountEur = Math.round((simulatedBudget * m.weightPct) / 100);
                return (
                  <li key={m.number} className="ld-m-row">
                    <div className="ld-m-left">
                      <span className="font-mono ld-m-idx">
                        Hito {m.number} · {m.weightPct}{'\u00A0'}%
                      </span>
                      <span className="ld-m-title">{m.title}</span>
                    </div>
                    <div className="ld-m-right">
                      <span className="font-mono ld-m-eur">
                        {amountEur.toLocaleString('es-ES')}{'\u00A0'}€
                      </span>
                      <span className={`font-mono ld-m-status is-${m.tone}`}>{m.stateLabel}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
