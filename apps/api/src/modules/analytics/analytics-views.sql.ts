/**
 * Anonymized Data Moat SQL views (PostgreSQL 16) for Landu B2B Benchmarking & ERS.
 *
 * Privacy guarantee:
 * - Strictly k-anonymous (`HAVING COUNT(*) >= 5`).
 * - Zero organization IDs, legal names, tax IDs, emails, or single-project rows exposed.
 * - Execution Reliability Score (ERS):
 *     ERS = CLAMP(0, 100, 100 - (1.5 * delay_pct + 2.5 * change_order_pct + 25 * culpable_disputes))
 */
export const K_ANONYMITY_THRESHOLD = 5;

export const DATA_MOAT_SQL_VIEWS = {
  v_landu_ers_anonymized: `
CREATE OR REPLACE VIEW public.v_landu_ers_anonymized AS
SELECT
  b.vertical_id,
  COALESCE(b.structured_brief_json->>'processType', 'erp_api_integration') AS process_type,
  COUNT(*)::int AS sample_size,
  ROUND(AVG(
    GREATEST(
      0,
      LEAST(
        100,
        100
        - (1.5 * COALESCE((b.structured_brief_json->>'delayPct')::numeric, 4.0))
        - (2.5 * COALESCE((b.structured_brief_json->>'changeOrderPct')::numeric, 3.0))
        - (25.0 * COALESCE((b.structured_brief_json->>'culpableDisputes')::numeric, 0))
      )
    )
  ), 1) AS avg_ers_score
FROM public.briefs b
INNER JOIN public.challenges c ON c.id = b.challenge_id
WHERE c.state IN ('EXECUTING', 'COMPLETED')
GROUP BY b.vertical_id, COALESCE(b.structured_brief_json->>'processType', 'erp_api_integration')
HAVING COUNT(*) >= ${K_ANONYMITY_THRESHOLD};
`.trim(),

  v_landu_benchmark_k_anon: `
CREATE OR REPLACE VIEW public.v_landu_benchmark_k_anon AS
SELECT
  COALESCE(b.structured_brief_json->>'erpSystem', 'ERP Estándar') AS erp_system,
  COALESCE(b.structured_brief_json->>'processType', 'erp_api_integration') AS process_type,
  COUNT(*)::int AS sample_size,
  PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY c.budget_max_cents / 100.0) AS p25_eur,
  PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY c.budget_max_cents / 100.0) AS p50_eur,
  PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY c.budget_max_cents / 100.0) AS p75_eur
FROM public.challenges c
INNER JOIN public.briefs b ON b.challenge_id = c.id
WHERE c.budget_max_cents IS NOT NULL
GROUP BY
  COALESCE(b.structured_brief_json->>'erpSystem', 'ERP Estándar'),
  COALESCE(b.structured_brief_json->>'processType', 'erp_api_integration')
HAVING COUNT(*) >= ${K_ANONYMITY_THRESHOLD};
`.trim(),
} as const;
