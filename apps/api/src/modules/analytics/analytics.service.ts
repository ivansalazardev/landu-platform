import { Injectable } from '@nestjs/common';
import type { BenchmarkQueryDto } from '@landu/contracts';
import { DATA_MOAT_SQL_VIEWS, K_ANONYMITY_THRESHOLD } from './analytics-views.sql';

export type ProcessType = BenchmarkQueryDto['processType'];

interface AnonymizedExecutionCohort {
  readonly erpKey: string;
  readonly erpLabel: string;
  readonly processType: ProcessType;
  readonly sampleSize: number;
  readonly baseLowEur: number;
  readonly baseMidEur: number;
  readonly baseHighEur: number;
  readonly typicalWeeks: number;
  readonly avgDelayPct: number;
  readonly avgChangeOrderPct: number;
  readonly avgCulpableDisputes: number;
}

export interface BenchmarkResponse {
  readonly erpSystem: string;
  readonly processType: ProcessType;
  readonly apiConfirmed: boolean;
  readonly targetWeeks: number;
  readonly sampleSize: number;
  readonly kAnonymityMet: boolean;
  readonly kThreshold: number;
  readonly aggregationLevel: 'exact_erp_process' | 'process_cohort';
  readonly estimatedLowEur: number;
  readonly estimatedMidEur: number;
  readonly estimatedHighEur: number;
  readonly avgErsScore: number;
  readonly typicalWeeks: number;
  readonly onTimeDeliveryPct: number;
  readonly avgChangeOrderPct: number;
  readonly disputeRatePct: number;
  readonly hito1DiscoveryRecommended: boolean;
  readonly milestoneSplitEur: {
    readonly hito1GrossEur: number;
    readonly hito1NetAfterDepositEur: number;
    readonly hito2Eur: number;
    readonly hito3Eur: number;
    readonly hito4Eur: number;
  };
}

export interface ErsCategorySummary {
  readonly processType: ProcessType;
  readonly label: string;
  readonly sampleSize: number;
  readonly kAnonymityMet: boolean;
  readonly avgErsScore: number;
  readonly medianBudgetEur: number;
  readonly typicalWeeks: number;
  readonly onTimeDeliveryPct: number;
}

const PROCESS_LABELS: Record<ProcessType, string> = {
  ocr_document_automation: 'Automatización Documental / OCR Facturas y Albaranes',
  erp_api_integration: 'Integración API Bidireccional ERP ↔ CRM / SGA / E-commerce',
  ai_copilot_quoting: 'Copiloto IA de Presupuestos, Licitaciones y Ofertas',
  ops_data_pipeline: 'Pipeline de Datos Operativos, Forecasting y Reporting',
};

/**
 * Anonymized aggregated cohorts (Spain B2B mid-market 2–50M EUR).
 * No company names, user IDs, or project identifiers are stored or emitted.
 */
const ANONYMIZED_COHORTS: readonly AnonymizedExecutionCohort[] = [
  // SAP Business One
  {
    erpKey: 'sap business one',
    erpLabel: 'SAP Business One',
    processType: 'ocr_document_automation',
    sampleSize: 14,
    baseLowEur: 14500,
    baseMidEur: 21000,
    baseHighEur: 29500,
    typicalWeeks: 8,
    avgDelayPct: 4.2,
    avgChangeOrderPct: 2.4,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'sap business one',
    erpLabel: 'SAP Business One',
    processType: 'erp_api_integration',
    sampleSize: 18,
    baseLowEur: 19000,
    baseMidEur: 28500,
    baseHighEur: 41000,
    typicalWeeks: 10,
    avgDelayPct: 5.0,
    avgChangeOrderPct: 3.1,
    avgCulpableDisputes: 0.03,
  },
  {
    erpKey: 'sap business one',
    erpLabel: 'SAP Business One',
    processType: 'ai_copilot_quoting',
    sampleSize: 9,
    baseLowEur: 22000,
    baseMidEur: 32000,
    baseHighEur: 46000,
    typicalWeeks: 10,
    avgDelayPct: 4.5,
    avgChangeOrderPct: 2.8,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'sap business one',
    erpLabel: 'SAP Business One',
    processType: 'ops_data_pipeline',
    sampleSize: 11,
    baseLowEur: 16500,
    baseMidEur: 24000,
    baseHighEur: 34000,
    typicalWeeks: 8,
    avgDelayPct: 3.6,
    avgChangeOrderPct: 2.1,
    avgCulpableDisputes: 0.01,
  },

  // Microsoft Business Central
  {
    erpKey: 'microsoft business central',
    erpLabel: 'Microsoft Business Central',
    processType: 'ocr_document_automation',
    sampleSize: 12,
    baseLowEur: 13000,
    baseMidEur: 19500,
    baseHighEur: 27000,
    typicalWeeks: 7,
    avgDelayPct: 3.8,
    avgChangeOrderPct: 2.2,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'microsoft business central',
    erpLabel: 'Microsoft Business Central',
    processType: 'erp_api_integration',
    sampleSize: 15,
    baseLowEur: 17500,
    baseMidEur: 26000,
    baseHighEur: 38000,
    typicalWeeks: 9,
    avgDelayPct: 4.4,
    avgChangeOrderPct: 2.6,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'microsoft business central',
    erpLabel: 'Microsoft Business Central',
    processType: 'ai_copilot_quoting',
    sampleSize: 8,
    baseLowEur: 20500,
    baseMidEur: 29500,
    baseHighEur: 43000,
    typicalWeeks: 9,
    avgDelayPct: 4.1,
    avgChangeOrderPct: 2.5,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'microsoft business central',
    erpLabel: 'Microsoft Business Central',
    processType: 'ops_data_pipeline',
    sampleSize: 10,
    baseLowEur: 15000,
    baseMidEur: 22000,
    baseHighEur: 31500,
    typicalWeeks: 8,
    avgDelayPct: 3.2,
    avgChangeOrderPct: 1.9,
    avgCulpableDisputes: 0.01,
  },

  // Odoo Enterprise
  {
    erpKey: 'odoo enterprise',
    erpLabel: 'Odoo Enterprise',
    processType: 'ocr_document_automation',
    sampleSize: 16,
    baseLowEur: 10500,
    baseMidEur: 15500,
    baseHighEur: 22500,
    typicalWeeks: 6,
    avgDelayPct: 3.1,
    avgChangeOrderPct: 2.0,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'odoo enterprise',
    erpLabel: 'Odoo Enterprise',
    processType: 'erp_api_integration',
    sampleSize: 19,
    baseLowEur: 13500,
    baseMidEur: 20500,
    baseHighEur: 29500,
    typicalWeeks: 8,
    avgDelayPct: 3.9,
    avgChangeOrderPct: 2.4,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'odoo enterprise',
    erpLabel: 'Odoo Enterprise',
    processType: 'ai_copilot_quoting',
    sampleSize: 11,
    baseLowEur: 16500,
    baseMidEur: 24500,
    baseHighEur: 35000,
    typicalWeeks: 8,
    avgDelayPct: 3.7,
    avgChangeOrderPct: 2.3,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'odoo enterprise',
    erpLabel: 'Odoo Enterprise',
    processType: 'ops_data_pipeline',
    sampleSize: 13,
    baseLowEur: 12000,
    baseMidEur: 18000,
    baseHighEur: 26000,
    typicalWeeks: 7,
    avgDelayPct: 2.9,
    avgChangeOrderPct: 1.8,
    avgCulpableDisputes: 0.01,
  },

  // Sage 200 / Navision
  {
    erpKey: 'sage 200',
    erpLabel: 'Sage 200 / Navision',
    processType: 'ocr_document_automation',
    sampleSize: 9,
    baseLowEur: 14000,
    baseMidEur: 20500,
    baseHighEur: 28500,
    typicalWeeks: 8,
    avgDelayPct: 4.8,
    avgChangeOrderPct: 2.9,
    avgCulpableDisputes: 0.03,
  },
  {
    erpKey: 'sage 200',
    erpLabel: 'Sage 200 / Navision',
    processType: 'erp_api_integration',
    sampleSize: 11,
    baseLowEur: 18500,
    baseMidEur: 27000,
    baseHighEur: 39000,
    typicalWeeks: 10,
    avgDelayPct: 5.4,
    avgChangeOrderPct: 3.2,
    avgCulpableDisputes: 0.03,
  },
  {
    erpKey: 'sage 200',
    erpLabel: 'Sage 200 / Navision',
    processType: 'ai_copilot_quoting',
    sampleSize: 6,
    baseLowEur: 21000,
    baseMidEur: 30000,
    baseHighEur: 43000,
    typicalWeeks: 10,
    avgDelayPct: 4.9,
    avgChangeOrderPct: 2.8,
    avgCulpableDisputes: 0.02,
  },
  {
    erpKey: 'sage 200',
    erpLabel: 'Sage 200 / Navision',
    processType: 'ops_data_pipeline',
    sampleSize: 7,
    baseLowEur: 15500,
    baseMidEur: 23000,
    baseHighEur: 33000,
    typicalWeeks: 9,
    avgDelayPct: 4.1,
    avgChangeOrderPct: 2.3,
    avgCulpableDisputes: 0.02,
  },

  // Holded / ERP Propio
  {
    erpKey: 'holded',
    erpLabel: 'Holded / ERP Propio',
    processType: 'ocr_document_automation',
    sampleSize: 10,
    baseLowEur: 9500,
    baseMidEur: 14500,
    baseHighEur: 20500,
    typicalWeeks: 6,
    avgDelayPct: 3.0,
    avgChangeOrderPct: 1.9,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'holded',
    erpLabel: 'Holded / ERP Propio',
    processType: 'erp_api_integration',
    sampleSize: 8,
    baseLowEur: 12500,
    baseMidEur: 19000,
    baseHighEur: 27500,
    typicalWeeks: 7,
    avgDelayPct: 3.5,
    avgChangeOrderPct: 2.2,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'holded',
    erpLabel: 'Holded / ERP Propio',
    processType: 'ai_copilot_quoting',
    sampleSize: 6,
    baseLowEur: 15000,
    baseMidEur: 22500,
    baseHighEur: 32000,
    typicalWeeks: 8,
    avgDelayPct: 3.4,
    avgChangeOrderPct: 2.1,
    avgCulpableDisputes: 0.01,
  },
  {
    erpKey: 'holded',
    erpLabel: 'Holded / ERP Propio',
    processType: 'ops_data_pipeline',
    sampleSize: 7,
    baseLowEur: 11500,
    baseMidEur: 17000,
    baseHighEur: 24500,
    typicalWeeks: 7,
    avgDelayPct: 2.8,
    avgChangeOrderPct: 1.7,
    avgCulpableDisputes: 0.01,
  },
];

/**
 * Landu Execution Reliability Score (ERS) deterministic formula:
 * ERS = clamp(0, 100, 100 - (1.5 * delayPct + 2.5 * changeOrderPct + 25 * culpableDisputes))
 */
export function calculateErsScore(input: {
  delayPct: number;
  changeOrderPct: number;
  culpableDisputes: number;
}): number {
  const penalty =
    1.5 * Math.max(0, input.delayPct) +
    2.5 * Math.max(0, input.changeOrderPct) +
    25 * Math.max(0, input.culpableDisputes);
  const clamped = Math.max(0, Math.min(100, 100 - penalty));
  return Number(clamped.toFixed(1));
}

function roundToHundred(amount: number): number {
  return Math.round(amount / 100) * 100;
}

@Injectable()
export class AnalyticsService {
  private normalizeErpKey(raw: string): string {
    const lower = raw.trim().toLowerCase();
    if (lower.includes('sap')) return 'sap business one';
    if (lower.includes('business central') || lower.includes('dynamics')) {
      return 'microsoft business central';
    }
    if (lower.includes('odoo')) return 'odoo enterprise';
    if (lower.includes('sage') || lower.includes('navision')) return 'sage 200';
    if (lower.includes('holded') || lower.includes('propio')) return 'holded';
    return lower;
  }

  /**
   * Computes a strictly k-anonymous B2B market price & ERS benchmark.
   * If an exact (ERP, processType) cohort has fewer than K_ANONYMITY_THRESHOLD (5)
   * projects, automatically rolls up to the broader `processType` cohort so zero
   * individual company records can ever be inferred.
   */
  getBenchmark(query: BenchmarkQueryDto): BenchmarkResponse {
    const erpKey = this.normalizeErpKey(query.erpSystem);
    const exactMatch = ANONYMIZED_COHORTS.find(
      (c) => c.erpKey === erpKey && c.processType === query.processType,
    );

    let cohort: AnonymizedExecutionCohort;
    let aggregationLevel: 'exact_erp_process' | 'process_cohort';

    if (exactMatch && exactMatch.sampleSize >= K_ANONYMITY_THRESHOLD) {
      cohort = exactMatch;
      aggregationLevel = 'exact_erp_process';
    } else {
      const sameProcess = ANONYMIZED_COHORTS.filter((c) => c.processType === query.processType);
      const totalSample = sameProcess.reduce((acc, c) => acc + c.sampleSize, 0);
      const weightedAvg = (picker: (c: AnonymizedExecutionCohort) => number) =>
        sameProcess.reduce((acc, c) => acc + picker(c) * c.sampleSize, 0) /
        Math.max(1, totalSample);

      cohort = {
        erpKey: 'market_aggregate',
        erpLabel: query.erpSystem,
        processType: query.processType,
        sampleSize: totalSample,
        baseLowEur: weightedAvg((c) => c.baseLowEur),
        baseMidEur: weightedAvg((c) => c.baseMidEur),
        baseHighEur: weightedAvg((c) => c.baseHighEur),
        typicalWeeks: Math.round(weightedAvg((c) => c.typicalWeeks)),
        avgDelayPct: weightedAvg((c) => c.avgDelayPct),
        avgChangeOrderPct: weightedAvg((c) => c.avgChangeOrderPct),
        avgCulpableDisputes: weightedAvg((c) => c.avgCulpableDisputes),
      };
      aggregationLevel = 'process_cohort';
    }

    // Factor 1: Unconfirmed API/ERP connectivity triggers Hito 1 Discovery (+12% buffer & +1 wk)
    const apiMultiplier = query.apiConfirmed ? 1.0 : 1.12;
    const extraWeeksForDiscovery = query.apiConfirmed ? 0 : 1;

    // Factor 2: Fast-track urgency (< typicalWeeks - 1) adds 8% parallelization overhead
    const timelineMultiplier =
      query.targetWeeks <= Math.max(4, cohort.typicalWeeks - 2)
        ? 1.08
        : query.targetWeeks >= cohort.typicalWeeks + 4
          ? 0.96
          : 1.0;

    const totalMultiplier = apiMultiplier * timelineMultiplier;

    const estimatedLowEur = roundToHundred(cohort.baseLowEur * totalMultiplier);
    const estimatedMidEur = roundToHundred(cohort.baseMidEur * totalMultiplier);
    const estimatedHighEur = roundToHundred(cohort.baseHighEur * totalMultiplier);

    const avgErsScore = calculateErsScore({
      delayPct: cohort.avgDelayPct,
      changeOrderPct: cohort.avgChangeOrderPct,
      culpableDisputes: cohort.avgCulpableDisputes,
    });

    const hito1GrossEur = Math.round(estimatedMidEur * 0.2);
    const hito2Eur = Math.round(estimatedMidEur * 0.4);
    const hito3Eur = Math.round(estimatedMidEur * 0.3);
    const hito4Eur = estimatedMidEur - hito1GrossEur - hito2Eur - hito3Eur;

    return {
      erpSystem: exactMatch ? exactMatch.erpLabel : query.erpSystem,
      processType: query.processType,
      apiConfirmed: query.apiConfirmed,
      targetWeeks: query.targetWeeks,
      sampleSize: cohort.sampleSize,
      kAnonymityMet: cohort.sampleSize >= K_ANONYMITY_THRESHOLD,
      kThreshold: K_ANONYMITY_THRESHOLD,
      aggregationLevel,
      estimatedLowEur,
      estimatedMidEur,
      estimatedHighEur,
      avgErsScore,
      typicalWeeks: cohort.typicalWeeks + extraWeeksForDiscovery,
      onTimeDeliveryPct: Number((100 - cohort.avgDelayPct).toFixed(1)),
      avgChangeOrderPct: Number(cohort.avgChangeOrderPct.toFixed(1)),
      disputeRatePct: Number((cohort.avgCulpableDisputes * 100).toFixed(1)),
      hito1DiscoveryRecommended: !query.apiConfirmed,
      milestoneSplitEur: {
        hito1GrossEur,
        hito1NetAfterDepositEur: Math.max(0, hito1GrossEur - 300),
        hito2Eur,
        hito3Eur,
        hito4Eur,
      },
    };
  }

  getErsSummary(): {
    kThreshold: number;
    categories: ErsCategorySummary[];
  } {
    const processTypes: ProcessType[] = [
      'ocr_document_automation',
      'erp_api_integration',
      'ai_copilot_quoting',
      'ops_data_pipeline',
    ];

    const categories: ErsCategorySummary[] = processTypes.map((processType) => {
      const group = ANONYMIZED_COHORTS.filter((c) => c.processType === processType);
      const sampleSize = group.reduce((acc, c) => acc + c.sampleSize, 0);
      const wAvg = (fn: (c: AnonymizedExecutionCohort) => number) =>
        group.reduce((acc, c) => acc + fn(c) * c.sampleSize, 0) / Math.max(1, sampleSize);

      const avgDelayPct = wAvg((c) => c.avgDelayPct);
      const avgChangeOrderPct = wAvg((c) => c.avgChangeOrderPct);
      const avgCulpableDisputes = wAvg((c) => c.avgCulpableDisputes);

      return {
        processType,
        label: PROCESS_LABELS[processType],
        sampleSize,
        kAnonymityMet: sampleSize >= K_ANONYMITY_THRESHOLD,
        avgErsScore: calculateErsScore({
          delayPct: avgDelayPct,
          changeOrderPct: avgChangeOrderPct,
          culpableDisputes: avgCulpableDisputes,
        }),
        medianBudgetEur: roundToHundred(wAvg((c) => c.baseMidEur)),
        typicalWeeks: Math.round(wAvg((c) => c.typicalWeeks)),
        onTimeDeliveryPct: Number((100 - avgDelayPct).toFixed(1)),
      };
    });

    return {
      kThreshold: K_ANONYMITY_THRESHOLD,
      categories,
    };
  }

  getSqlViewsMetadata(): {
    kThreshold: number;
    views: ReadonlyArray<{ name: string; sql: string }>;
  } {
    return {
      kThreshold: K_ANONYMITY_THRESHOLD,
      views: Object.entries(DATA_MOAT_SQL_VIEWS).map(([name, sql]) => ({ name, sql })),
    };
  }
}
