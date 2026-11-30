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

export function EscrowSimulator() {
  const [simulatedBudget, setSimulatedBudget] = useState<number>(26_000);

  const m1Gross = Math.round(simulatedBudget * 0.2);
  const m1NetAfterDeposit = m1Gross - 300;
  const providerPayout = Math.round(simulatedBudget * 0.9);
  const landuFeeBase = Math.round(simulatedBudget * 0.1);
  const landuFeeVat = Math.round(landuFeeBase * 0.21);

  return (
    <section
      className="lp-band lp-band-obsidian"
      aria-labelledby="escrow-simulator-heading"
    >
      <div className="container">
        <div className="lp-escrow-grid">
          <div className="lp-escrow-copy">
            <span className="lp-eyebrow-dark">Custodia financiera SEPA</span>
            <h2 id="escrow-simulator-heading" className="lp-h2-dark">
              Pagos liberados contra hitos verificables. Landu jamás toca tus fondos.
            </h2>
            <p className="lp-lead-dark">
              Cada proyecto abre un <strong>vIBAN segregado</strong> en Entidad de Dinero
              Electrónico regulada. Cada movimiento se registra en partida doble inmutable con
              silencio positivo de 5 días hábiles y mediación vinculante en menos de 72{'\u00A0'}h.
            </p>

            <div
              className="lp-ledger"
              aria-label="Resumen de partida doble"
              aria-live="polite"
            >
              <div className="lp-ledger-head">
                <span>Asiento de liquidación</span>
                <span className="lp-ledger-tag">Partida doble</span>
              </div>
              <div className="lp-ledger-row">
                <span>Depósito deducido en Hito 1</span>
                <span className="lp-ledger-val">−300,00{'\u00A0'}€</span>
              </div>
              <div className="lp-ledger-row">
                <span>Neto a transferir en Hito 1 (20{'\u00A0'}% − 300{'\u00A0'}€)</span>
                <span className="lp-ledger-val">
                  {m1NetAfterDeposit.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="lp-ledger-row">
                <span>Liquidación a boutique (90{'\u00A0'}%)</span>
                <span className="lp-ledger-val">
                  +{providerPayout.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="lp-ledger-row">
                <span>Comisión éxito Landu (10{'\u00A0'}% + IVA)</span>
                <span className="lp-ledger-val">
                  +{landuFeeBase.toLocaleString('es-ES')},00{'\u00A0'}€ (+
                  {landuFeeVat.toLocaleString('es-ES')}{'\u00A0'}€ IVA)
                </span>
              </div>
              <div className="lp-ledger-row lp-ledger-total">
                <span>Balance invariante del libro mayor</span>
                <span>0,00{'\u00A0'}€ · Verificado</span>
              </div>
            </div>
          </div>

          <div className="lp-sim-panel">
            <div className="lp-sim-top">
              <div>
                <span className="lp-sim-label">Presupuesto cerrado</span>
                <div className="font-mono lp-sim-amount" aria-live="polite">
                  {simulatedBudget.toLocaleString('es-ES')}{'\u00A0'}€
                </div>
              </div>
              <div className="lp-budget-pills" role="group" aria-label="Seleccionar presupuesto">
                {BUDGET_PRESETS.map((amount) => {
                  const isActive = simulatedBudget === amount;
                  return (
                    <button
                      key={amount}
                      id={`budget-preset-${amount}`}
                      type="button"
                      aria-pressed={isActive}
                      className={`lp-budget-btn ${isActive ? 'active' : ''}`}
                      onClick={() => setSimulatedBudget(amount)}
                    >
                      {(amount / 1000).toFixed(0)}k{'\u00A0'}€
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lp-milestone-bar" aria-hidden="true">
              <div className="lp-milestone-seg-1" />
              <div className="lp-milestone-seg-2" />
              <div className="lp-milestone-seg-3" />
              <div className="lp-milestone-seg-4" />
            </div>

            <ol className="lp-milestone-list">
              {MILESTONE_SPEC.map((m) => {
                const amountEur = Math.round((simulatedBudget * m.weightPct) / 100);
                return (
                  <li key={m.number} className="lp-milestone-row">
                    <div className="lp-milestone-row-left">
                      <span className="font-mono lp-milestone-idx">
                        Hito {m.number} · {m.weightPct}{'\u00A0'}%
                      </span>
                      <span className="lp-milestone-desc">{m.title}</span>
                    </div>
                    <div className="lp-milestone-row-right">
                      <span className="font-mono lp-milestone-eur">
                        {amountEur.toLocaleString('es-ES')}{'\u00A0'}€
                      </span>
                      <span
                        className={`lp-milestone-status ${
                          m.tone === 'sage'
                            ? 'is-sage'
                            : m.tone === 'amber'
                              ? 'is-amber'
                              : 'is-muted'
                        }`}
                      >
                        {m.stateLabel}
                      </span>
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
