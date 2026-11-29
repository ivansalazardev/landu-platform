/**
 * Deterministic Mom-Test Pain Score (0-20) & Spain B2B Benchmark estimator.
 * Pure domain logic — zero framework or HTTP dependencies.
 */

export interface PainScoreInput {
  quantifiedCostText: string;
  successKpiText: string;
  deciderInvolvement: 'yes_ceo_coo' | 'committee' | 'exploring';
  commitmentMode: 'agenda_lock' | 'refundable_deposit_300';
  apiConfirmed: boolean;
  budgetMinEur: number;
  budgetMaxEur: number;
  erpSystem: string;
}

export interface PainScoreResult {
  painScore: number;
  qualified: boolean;
  requiresHito1AssumptionClause: boolean;
  hito1AssumptionClause: string | null;
  benchmarkEur: {
    low: number;
    mid: number;
    high: number;
  };
  qualificationReasons: string[];
}

export const PAIN_SCORE_QUALIFICATION_THRESHOLD = 13;

export function calculatePainScore(input: PainScoreInput): PainScoreResult {
  let score = 6;
  const reasons: string[] = [];

  const costText = input.quantifiedCostText.trim();
  const hasNumericCost = /\d/.test(costText);
  if (costText.length > 35 && hasNumericCost) {
    score += 5;
    reasons.push('Dolor económico/operativo cuantificado con métricas concretas (+5)');
  } else if (costText.length > 15) {
    score += 3;
    reasons.push('Dolor operativo descrito sin cuantificación completa (+3)');
  } else {
    reasons.push('Falta cuantificar el coste real del cuello de botella (+0)');
  }

  if (input.successKpiText.trim().length > 25) {
    score += 3;
    reasons.push('KPI objetivo de aceptación definido (+3)');
  }

  if (input.deciderInvolvement === 'yes_ceo_coo') {
    score += 4;
    reasons.push('Decisor económico (CEO/COO) comprometido en decisión (+4)');
  } else if (input.deciderInvolvement === 'committee') {
    score += 2;
    reasons.push('Decisión vía comité interno (+2)');
  } else {
    reasons.push('Fase exploratoria sin decisor confirmado (+0)');
  }

  if (input.commitmentMode === 'refundable_deposit_300') {
    score += 2;
    reasons.push('Compromiso reforzado con depósito reembolsable 300 EUR (+2)');
  } else {
    score += 1;
    reasons.push('Compromiso contractual de agenda de decisión (+1)');
  }

  const painScore = Math.min(20, Math.max(0, score));
  const rawMid = (input.budgetMinEur + input.budgetMaxEur) / 2;
  const adjustedMid = input.apiConfirmed
    ? Math.round(rawMid / 500) * 500
    : Math.round((rawMid * 1.08) / 500) * 500;

  const hito1AssumptionClause = input.apiConfirmed
    ? null
    : `Supuesto Técnico a Validar en Hito 1: El acceso API/base de datos de ${input.erpSystem} no está confirmado. El Hito 1 (20 %) incluye auditoría de conectividad y válvula de salida limpia sin penalización sobre el 80 % restante si existe bloqueo técnico insalvable.`;

  return {
    painScore,
    qualified: painScore >= PAIN_SCORE_QUALIFICATION_THRESHOLD,
    requiresHito1AssumptionClause: !input.apiConfirmed,
    hito1AssumptionClause,
    benchmarkEur: {
      low: Math.round((adjustedMid * 0.85) / 500) * 500,
      mid: adjustedMid,
      high: Math.round((adjustedMid * 1.15) / 500) * 500,
    },
    qualificationReasons: reasons,
  };
}
