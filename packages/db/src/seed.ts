import type { Pool } from 'pg';
import { createDbConnection } from './client.js';

export const DEFAULT_LEDGER_ACCOUNTS = [
  ['PSP_ESCROW_CASH', 'Fondos Segregados en Entidad EMI (vIBAN SEPA)', 'asset'],
  ['CLIENT_ESCROW_LIABILITY', 'Pasivo Custodia Hitos de Clientes', 'liability'],
  ['CLIENT_DEPOSIT_300_LIABILITY', 'Pasivo Depósitos de Seriedad Reembolsables (300 EUR)', 'liability'],
  ['PROVIDER_PAYABLE_90', 'Saldo Liquidable a Proveedores (90%)', 'liability'],
  ['LANDU_COMMISSION_REVENUE', 'Ingresos Comisión Éxito Landu (10%)', 'revenue'],
  ['LANDU_VERIFACTU_VAT_PAYABLE', 'IVA Repercutido sobre Comisión Landu', 'liability'],
] as const;

export const AUTOMATION_AI_ES_SEED = {
  id: 'automation-ai-es',
  version: 1,
  displayName: 'Automatización Operativa, APIs ERP e IA Aplicada (España)',
  briefSchema: {
    blocks: ['A_PAIN_KPI', 'B_TECH_ERP', 'C_SECURITY_USERS', 'D_BUDGET_COMMITMENT'],
    questionCount: 12,
  },
  proposalTemplateSchema: {
    blocks: 9,
    minWarrantyWeeks: 4,
    requireNamedSeniorTeam: true,
  },
  knockoutRules: {
    maxBudgetOverrunRatio: 1.2,
    maxDurationOverrunRatio: 1.35,
    minWarrantyWeeks: 4,
    requireEscrowAcceptance: true,
    requireNamedSeniorTeam: true,
  },
  rubricWeights: {
    technicalFit: 35,
    verifiedHistory: 25,
    planAndBudgetViability: 25,
    clarityAndRiskMitigation: 15,
  },
  defaultMilestonesBlueprint: [
    { number: 1, weightPct: 20, title: 'Descubrimiento Técnico, Accesos y Arquitectura Validada' },
    { number: 2, weightPct: 40, title: 'Desarrollo del Núcleo Funcional IA / Automatización en Staging' },
    { number: 3, weightPct: 30, title: 'Integración End-to-End, Pruebas de Usuario (UAT) y Documentación' },
    { number: 4, weightPct: 10, title: 'Puesta en Producción, Formación y Estabilidad 15 Días' },
  ],
};

export async function runSeed(pool: Pool): Promise<{ accountsSeeded: number; verticalPackId: string }> {
  for (const [code, name, kind] of DEFAULT_LEDGER_ACCOUNTS) {
    await pool.query(
      `INSERT INTO ledger_accounts (code, name, kind)
       VALUES ($1, $2, $3::account_kind)
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name`,
      [code, name, kind],
    );
  }

  await pool.query(
    `INSERT INTO vertical_packs (
       id, version, display_name, is_active,
       brief_schema, proposal_template_schema, knockout_rules,
       rubric_weights, default_milestones_blueprint
     )
     VALUES ($1, $2, $3, TRUE, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       version = EXCLUDED.version,
       display_name = EXCLUDED.display_name,
       is_active = TRUE`,
    [
      AUTOMATION_AI_ES_SEED.id,
      AUTOMATION_AI_ES_SEED.version,
      AUTOMATION_AI_ES_SEED.displayName,
      JSON.stringify(AUTOMATION_AI_ES_SEED.briefSchema),
      JSON.stringify(AUTOMATION_AI_ES_SEED.proposalTemplateSchema),
      JSON.stringify(AUTOMATION_AI_ES_SEED.knockoutRules),
      JSON.stringify(AUTOMATION_AI_ES_SEED.rubricWeights),
      JSON.stringify(AUTOMATION_AI_ES_SEED.defaultMilestonesBlueprint),
    ],
  );

  await pool.query(
    `INSERT INTO organizations (type, legal_name, tax_id, country_code, employee_band)
     VALUES ('landu_internal', 'Landu Platform Technologies S.L.', 'B00000001', 'ES', '1-10')
     ON CONFLICT (tax_id) DO NOTHING`,
  );

  return {
    accountsSeeded: DEFAULT_LEDGER_ACCOUNTS.length,
    verticalPackId: AUTOMATION_AI_ES_SEED.id,
  };
}

if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  const conn = createDbConnection();
  void runSeed(conn.pool)
    .then((res) => {
      console.log('Seed completed idempotently:', res);
    })
    .finally(() => conn.close());
}
