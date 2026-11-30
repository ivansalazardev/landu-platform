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
        <div className="lp-obsidian-grid">
          <div className="lp-obsidian-copy">
            <span className="lp-kicker-dark">
              Arquitectura Financiera y Legal · Invariante Contable
            </span>
            <h2 id="escrow-simulator-heading" className="lp-h2-dark">
              Custodia Escrow SEPA por 4 hitos. Landu jamás toca fondos de terceros.
            </h2>
            <p className="lp-lead-dark">
              Cada proyecto abre un <strong>vIBAN SEPA segregado</strong> en Entidad de Dinero
              Electrónico regulada. Todo movimiento se registra en un libro mayor inmutable de
              partida doble con balance cero verificable.
            </p>

            <div className="lp-dark-badges">
              <span className="lp-dark-badge-sage">PARTIDA DOBLE · BALANCE = 0,00{'\u00A0'}€</span>
              <span className="lp-dark-badge-amber">SILENCIO POSITIVO · 5 DÍAS HÁBILES</span>
              <span className="lp-dark-badge-crimson">MEDIACIÓN VINCULANTE · &lt; 72{'\u00A0'}H</span>
            </div>

            <div
              className="lp-ledger-box"
              aria-label="Resumen de partida doble"
              aria-live="polite"
            >
              <div className="lp-ledger-row">
                <span>DEPÓSITO SERIEDAD (DEDUCIDO EN HITO 1)</span>
                <span className="lp-ledger-val">-300,00{'\u00A0'}€</span>
              </div>
              <div className="lp-ledger-row">
                <span>NETO A TRANSFERIR EN HITO 1 (20{'\u00A0'}% − 300{'\u00A0'}€)</span>
                <span className="lp-ledger-val">
                  {m1NetAfterDeposit.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="lp-ledger-row">
                <span>LIQUIDACIÓN A BOUTIQUE VERIFICADA (90{'\u00A0'}%)</span>
                <span className="lp-ledger-val">
                  +{providerPayout.toLocaleString('es-ES')},00{'\u00A0'}€
                </span>
              </div>
              <div className="lp-ledger-row">
                <span>COMISIÓN ÉXITO LANDU (10{'\u00A0'}% + 21{'\u00A0'}% IVA VERIFACTU)</span>
                <span className="lp-ledger-val">
                  +{landuFeeBase.toLocaleString('es-ES')},00{'\u00A0'}€ (+
                  {landuFeeVat.toLocaleString('es-ES')}{'\u00A0'}€ IVA)
                </span>
              </div>
              <div className="lp-ledger-row lp-ledger-row-total">
                <span>BALANCE INVARIANTE LEDGER (PARTIDA DOBLE)</span>
                <span>0,00{'\u00A0'}€ · VERIFICADO</span>
              </div>
            </div>
          </div>

          <div className="lp-dark-panel">
            <div className="lp-dark-panel-head">
              <div>
                <span className="lp-kicker-dark">Simulador de Hitos 20 / 40 / 30 / 10</span>
                <div className="font-mono lp-dark-budget-val" aria-live="polite">
                  Presupuesto cerrado: {simulatedBudget.toLocaleString('es-ES')}{'\u00A0'}€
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

            <div className="lp-milestone-bar-dark" aria-hidden="true">
              <div className="lp-milestone-seg-1" />
              <div className="lp-milestone-seg-2" />
              <div className="lp-milestone-seg-3" />
              <div className="lp-milestone-seg-4" />
            </div>

            <div className="lp-milestones-dark-grid">
              {MILESTONE_SPEC.map((m) => {
                const amountEur = Math.round((simulatedBudget * m.weightPct) / 100);
                return (
                  <div key={m.number} className="lp-milestone-dark-card">
                    <div className="lp-milestone-top">
                      <span className="font-mono lp-milestone-label">
                        HITO {m.number} · {m.weightPct}{'\u00A0'}%
                      </span>
                      <span className="font-mono lp-milestone-amount">
                        {amountEur.toLocaleString('es-ES')}{'\u00A0'}€
                      </span>
                    </div>
                    <p className="lp-milestone-title">{m.title}</p>
                    <div>
                      {m.tone === 'sage' ? (
                        <span className="lp-dark-badge-sage">{m.stateLabel}</span>
                      ) : m.tone === 'amber' ? (
                        <span className="lp-dark-badge-amber">{m.stateLabel}</span>
                      ) : (
                        <span className="font-mono lp-milestone-status-muted">{m.stateLabel}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
