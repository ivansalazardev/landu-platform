export type ProcessTypeKey =
  | 'ocr_document_automation'
  | 'erp_api_integration'
  | 'ai_copilot_quoting'
  | 'ops_data_pipeline';

export interface BenchmarkResult {
  readonly erpSystem: string;
  readonly processType: ProcessTypeKey;
  readonly apiConfirmed: boolean;
  readonly targetWeeks: number;
  readonly sampleSize: number;
  readonly kAnonymityMet: boolean;
  readonly estimatedLowEur: number;
  readonly estimatedMidEur: number;
  readonly estimatedHighEur: number;
  readonly avgErsScore: number;
  readonly typicalWeeks: number;
  readonly onTimeDeliveryPct: number;
  readonly avgChangeOrderPct: number;
  readonly hito1DiscoveryRecommended: boolean;
  readonly milestoneSplitEur: {
    readonly hito1GrossEur: number;
    readonly hito1NetAfterDepositEur: number;
    readonly hito2Eur: number;
    readonly hito3Eur: number;
    readonly hito4Eur: number;
  };
}

export const ERP_OPTIONS = [
  'SAP Business One',
  'Microsoft Business Central',
  'Odoo Enterprise',
  'Sage 200 / Navision',
  'Holded / ERP Propio',
] as const;

export const PROCESS_OPTIONS: ReadonlyArray<{
  value: ProcessTypeKey;
  label: string;
  shortLabel: string;
}> = [
  {
    value: 'ocr_document_automation',
    label: 'Automatización Documental / OCR Facturas y Albaranes',
    shortLabel: 'OCR & Automatización Documental',
  },
  {
    value: 'erp_api_integration',
    label: 'Integración API Bidireccional ERP ↔ CRM / SGA / E-commerce',
    shortLabel: 'Integración API ERP',
  },
  {
    value: 'ai_copilot_quoting',
    label: 'Copiloto IA de Presupuestos, Licitaciones y Ofertas',
    shortLabel: 'Copiloto IA de Ofertas',
  },
  {
    value: 'ops_data_pipeline',
    label: 'Pipeline de Datos Operativos, Forecasting y Reporting',
    shortLabel: 'Data Pipeline & Forecasting',
  },
];

interface CohortSeed {
  erp: string;
  processType: ProcessTypeKey;
  sampleSize: number;
  low: number;
  mid: number;
  high: number;
  weeks: number;
  delayPct: number;
  coPct: number;
  disputes: number;
}

const SEEDS: readonly CohortSeed[] = [
  { erp: 'SAP Business One', processType: 'ocr_document_automation', sampleSize: 14, low: 14500, mid: 21000, high: 29500, weeks: 8, delayPct: 4.2, coPct: 2.4, disputes: 0.02 },
  { erp: 'SAP Business One', processType: 'erp_api_integration', sampleSize: 18, low: 19000, mid: 28500, high: 41000, weeks: 10, delayPct: 5.0, coPct: 3.1, disputes: 0.03 },
  { erp: 'SAP Business One', processType: 'ai_copilot_quoting', sampleSize: 9, low: 22000, mid: 32000, high: 46000, weeks: 10, delayPct: 4.5, coPct: 2.8, disputes: 0.02 },
  { erp: 'SAP Business One', processType: 'ops_data_pipeline', sampleSize: 11, low: 16500, mid: 24000, high: 34000, weeks: 8, delayPct: 3.6, coPct: 2.1, disputes: 0.01 },
  { erp: 'Microsoft Business Central', processType: 'ocr_document_automation', sampleSize: 12, low: 13000, mid: 19500, high: 27000, weeks: 7, delayPct: 3.8, coPct: 2.2, disputes: 0.01 },
  { erp: 'Microsoft Business Central', processType: 'erp_api_integration', sampleSize: 15, low: 17500, mid: 26000, high: 38000, weeks: 9, delayPct: 4.4, coPct: 2.6, disputes: 0.02 },
  { erp: 'Microsoft Business Central', processType: 'ai_copilot_quoting', sampleSize: 8, low: 20500, mid: 29500, high: 43000, weeks: 9, delayPct: 4.1, coPct: 2.5, disputes: 0.02 },
  { erp: 'Microsoft Business Central', processType: 'ops_data_pipeline', sampleSize: 10, low: 15000, mid: 22000, high: 31500, weeks: 8, delayPct: 3.2, coPct: 1.9, disputes: 0.01 },
  { erp: 'Odoo Enterprise', processType: 'ocr_document_automation', sampleSize: 16, low: 10500, mid: 15500, high: 22500, weeks: 6, delayPct: 3.1, coPct: 2.0, disputes: 0.01 },
  { erp: 'Odoo Enterprise', processType: 'erp_api_integration', sampleSize: 19, low: 13500, mid: 20500, high: 29500, weeks: 8, delayPct: 3.9, coPct: 2.4, disputes: 0.02 },
  { erp: 'Odoo Enterprise', processType: 'ai_copilot_quoting', sampleSize: 11, low: 16500, mid: 24500, high: 35000, weeks: 8, delayPct: 3.7, coPct: 2.3, disputes: 0.01 },
  { erp: 'Odoo Enterprise', processType: 'ops_data_pipeline', sampleSize: 13, low: 12000, mid: 18000, high: 26000, weeks: 7, delayPct: 2.9, coPct: 1.8, disputes: 0.01 },
  { erp: 'Sage 200 / Navision', processType: 'ocr_document_automation', sampleSize: 9, low: 14000, mid: 20500, high: 28500, weeks: 8, delayPct: 4.8, coPct: 2.9, disputes: 0.03 },
  { erp: 'Sage 200 / Navision', processType: 'erp_api_integration', sampleSize: 11, low: 18500, mid: 27000, high: 39000, weeks: 10, delayPct: 5.4, coPct: 3.2, disputes: 0.03 },
  { erp: 'Sage 200 / Navision', processType: 'ai_copilot_quoting', sampleSize: 6, low: 21000, mid: 30000, high: 43000, weeks: 10, delayPct: 4.9, coPct: 2.8, disputes: 0.02 },
  { erp: 'Sage 200 / Navision', processType: 'ops_data_pipeline', sampleSize: 7, low: 15500, mid: 23000, high: 33000, weeks: 9, delayPct: 4.1, coPct: 2.3, disputes: 0.02 },
  { erp: 'Holded / ERP Propio', processType: 'ocr_document_automation', sampleSize: 10, low: 9500, mid: 14500, high: 20500, weeks: 6, delayPct: 3.0, coPct: 1.9, disputes: 0.01 },
  { erp: 'Holded / ERP Propio', processType: 'erp_api_integration', sampleSize: 8, low: 12500, mid: 19000, high: 27500, weeks: 7, delayPct: 3.5, coPct: 2.2, disputes: 0.01 },
  { erp: 'Holded / ERP Propio', processType: 'ai_copilot_quoting', sampleSize: 6, low: 15000, mid: 22500, high: 32000, weeks: 8, delayPct: 3.4, coPct: 2.1, disputes: 0.01 },
  { erp: 'Holded / ERP Propio', processType: 'ops_data_pipeline', sampleSize: 7, low: 11500, mid: 17000, high: 24500, weeks: 7, delayPct: 2.8, coPct: 1.7, disputes: 0.01 },
];

export function computeLocalBenchmark(params: {
  erpSystem: string;
  processType: ProcessTypeKey;
  apiConfirmed: boolean;
  targetWeeks: number;
}): BenchmarkResult {
  const seed =
    SEEDS.find((s) => s.erp === params.erpSystem && s.processType === params.processType) ??
    SEEDS[0]!;

  const apiMult = params.apiConfirmed ? 1 : 1.12;
  const weeksExtra = params.apiConfirmed ? 0 : 1;
  const timeMult =
    params.targetWeeks <= Math.max(4, seed.weeks - 2)
      ? 1.08
      : params.targetWeeks >= seed.weeks + 4
        ? 0.96
        : 1;

  const mult = apiMult * timeMult;
  const round100 = (n: number) => Math.round((n * mult) / 100) * 100;

  const estimatedLowEur = round100(seed.low);
  const estimatedMidEur = round100(seed.mid);
  const estimatedHighEur = round100(seed.high);

  const avgErsScore = Number(
    Math.max(0, Math.min(100, 100 - (1.5 * seed.delayPct + 2.5 * seed.coPct + 25 * seed.disputes))).toFixed(1),
  );

  const hito1GrossEur = Math.round(estimatedMidEur * 0.2);
  const hito2Eur = Math.round(estimatedMidEur * 0.4);
  const hito3Eur = Math.round(estimatedMidEur * 0.3);
  const hito4Eur = estimatedMidEur - hito1GrossEur - hito2Eur - hito3Eur;

  return {
    erpSystem: seed.erp,
    processType: seed.processType,
    apiConfirmed: params.apiConfirmed,
    targetWeeks: params.targetWeeks,
    sampleSize: seed.sampleSize,
    kAnonymityMet: seed.sampleSize >= 5,
    estimatedLowEur,
    estimatedMidEur,
    estimatedHighEur,
    avgErsScore,
    typicalWeeks: seed.weeks + weeksExtra,
    onTimeDeliveryPct: Number((100 - seed.delayPct).toFixed(1)),
    avgChangeOrderPct: seed.coPct,
    hito1DiscoveryRecommended: !params.apiConfirmed,
    milestoneSplitEur: {
      hito1GrossEur,
      hito1NetAfterDepositEur: Math.max(0, hito1GrossEur - 300),
      hito2Eur,
      hito3Eur,
      hito4Eur,
    },
  };
}

export function getAllSsrCategoryBenchmarks(): Array<{
  processType: ProcessTypeKey;
  label: string;
  sampleSize: number;
  medianEur: number;
  avgErsScore: number;
  typicalWeeks: number;
}> {
  return PROCESS_OPTIONS.map((opt) => {
    const group = SEEDS.filter((s) => s.processType === opt.value);
    const total = group.reduce((a, b) => a + b.sampleSize, 0);
    const wAvg = (fn: (s: CohortSeed) => number) =>
      group.reduce((acc, s) => acc + fn(s) * s.sampleSize, 0) / Math.max(1, total);
    const delay = wAvg((s) => s.delayPct);
    const co = wAvg((s) => s.coPct);
    const disp = wAvg((s) => s.disputes);

    return {
      processType: opt.value,
      label: opt.shortLabel,
      sampleSize: total,
      medianEur: Math.round(wAvg((s) => s.mid) / 100) * 100,
      avgErsScore: Number((100 - (1.5 * delay + 2.5 * co + 25 * disp)).toFixed(1)),
      typicalWeeks: Math.round(wAvg((s) => s.weeks)),
    };
  });
}
