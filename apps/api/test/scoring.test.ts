import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { signLanduJwt } from '../src/common/guards/jwt-auth.guard';
import { createApiApp } from '../src/main';

test('ScoringModule evaluates 5 proposals (1 KO, 1 inflated >12%, 3 valid), logs Langfuse trace, applies HITL override, and emits quartile feedback', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const adminToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'mediator@landu.es',
      organizationId: crypto.randomUUID(),
      orgType: 'landu_internal',
      role: 'landu_mediator',
    });

    // 1. Create Brief (budgetMax = 30,000 EUR, targetWeeks = 8)
    const challengeId = crypto.randomUUID();
    const briefRes = await app.inject({
      method: 'POST',
      url: `/briefs/${challengeId}/generate`,
      payload: {
        verticalId: 'automation-ai-es',
        companySectorProfile: 'Distribución Industrial España (78 empleados)',
        manualProcessPain: 'Recepción manual de 140 pedidos PDF diarios hacia SAP B1.',
        quantifiedCostText: '3 administrativos 28h/semana (6.200 EUR/mes) y 4,5% errores.',
        successKpiText: 'Procesar 90% pedidos en <90 segundos con <1,5% revisión humana.',
        erpSystem: 'SAP Business One',
        infraMode: 'cloud_api',
        apiConfirmed: true,
        dataFormats: 'PDFs y emails',
        usersSummary: '6 administrativos',
        securityRequirements: 'RGPD UE ZDR',
        internalOwnerCommitment: 'COO 3h/sem',
        targetWeeks: 8,
        budgetMinEur: 20_000,
        budgetMaxEur: 30_000,
        deciderInvolvement: 'yes_ceo_coo',
        commitmentMode: 'refundable_deposit_300',
      },
    });
    assert.equal(briefRes.statusCode, 201);

    // 2. Invite 5 providers (3 seeded + 2 extra for inflated & KO)
    const p1 = '10000000-0000-4000-8000-000000000001'; // Kinetix (73 EUR/h)
    const p2 = '10000000-0000-4000-8000-000000000002'; // Nexo (78 EUR/h)
    const p3 = '10000000-0000-4000-8000-000000000003'; // Vertice (64 EUR/h)
    const p4 = crypto.randomUUID(); // Inflated > 12% over default 75 EUR/h -> 95 EUR/h
    const p5 = crypto.randomUUID(); // KO-1 Over budget (> 36,000 EUR)

    await app.inject({
      method: 'POST',
      url: '/proposals/invitations',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { challengeId, providerOrgIds: [p1, p2, p3, p4, p5], windowBusinessDays: 5 },
    });

    const submit = async (providerOrgId: string, price: number, hours: number, weeks: number) => {
      const token = signLanduJwt({
        userId: crypto.randomUUID(),
        email: `p-${providerOrgId.slice(0, 4)}@boutique.es`,
        organizationId: providerOrgId,
        orgType: 'provider',
        role: 'provider_owner',
      });
      const res = await app.inject({
        method: 'POST',
        url: '/proposals',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          challengeId,
          architectureApproach:
            'Pipeline Python en Azure Europa con OCR/LLM ZDR, cola de excepciones y conector SAP Business One probado.',
          milestonesPlan: [
            { number: 1, weightPct: 20, deliveryWeek: 2, binaryDeliverable: 'Arquitectura y sandbox SAP B1.' },
            { number: 2, weightPct: 40, deliveryWeek: 5, binaryDeliverable: 'Pipeline OCR/LLM en staging UE.' },
            { number: 3, weightPct: 30, deliveryWeek: 7, binaryDeliverable: 'Integración E2E y UAT aprobada.' },
            { number: 4, weightPct: 10, deliveryWeek: weeks, binaryDeliverable: 'Producción 15 días estable.' },
          ],
          fixedPriceEur: price,
          estimatedHours: hours,
          monthlyRunCostEur: 190,
          teamAllocations: [
            {
              role: 'Tech Lead',
              namedProfile: 'Ana G.',
              yearsExperience: 9,
              dedicationPct: 40,
              hours: Math.round(hours * 0.35),
            },
            {
              role: 'AI Engineer',
              namedProfile: 'Luis P.',
              yearsExperience: 6,
              dedicationPct: 80,
              hours: Math.round(hours * 0.65),
            },
          ],
          verifiedCaseStudies: [
            'Integración SAP B1 pedidos PDF en distribución industrial.',
            'Extracción documental IA en fabricante industrial UE.',
          ],
          riskMatrixAndPlanB:
            'Si SAP B1 requiere capa intermedia, desplegamos conector HTTPS con cola de reintentos y logs auditables en Hito 1.',
          deliveryWeeks: weeks,
          warrantyWeeks: 8,
          acceptsEscrow: true,
          kickoffAvailableInDays: 7,
        },
      });
      assert.equal(res.statusCode, 201);
      return (res.json() as { proposalId: string }).proposalId;
    };

    const prop1Id = await submit(p1, 26_000, 355, 8); // ~73.2 EUR/h valid
    await submit(p2, 28_500, 365, 7); // ~78.1 EUR/h valid
    await submit(p3, 22_500, 350, 9); // ~64.3 EUR/h valid
    await submit(p4, 28_500, 300, 8); // 95 EUR/h (+26.7% over 75 EUR/h -> -10 pts penalty)
    await submit(p5, 42_000, 480, 9); // > 120% of 30k -> KO-1

    // 3. Evaluate Hybrid Top 3
    const evalRes = await app.inject({
      method: 'POST',
      url: `/scoring/${challengeId}/evaluate`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(evalRes.statusCode, 201);
    const body = evalRes.json() as {
      comparison: {
        totalProposalsEvaluated: number;
        knockoutRejectedCount: number;
        top3: Array<{ proposalId: string; providerOrgId: string; llmEvalTraceId: string; totalScore100: number }>;
      };
      feedback: Array<{ providerOrgId: string; knockoutReasons: string[]; parityWarning: string | null }>;
    };

    assert.equal(body.comparison.totalProposalsEvaluated, 5);
    assert.equal(body.comparison.knockoutRejectedCount, 1);
    assert.equal(body.comparison.top3.length, 3);
    assert.equal(body.comparison.top3[0]?.providerOrgId, p1);
    assert.ok(body.comparison.top3.every((c) => c.llmEvalTraceId.startsWith('lf_trace_')));
    // Both inflated (p4) and KO (p5) receive quartile feedback
    assert.equal(body.feedback.length, 2);
    assert.ok(body.feedback.some((f) => f.providerOrgId === p5 && f.knockoutReasons.length > 0));
    assert.ok(body.feedback.some((f) => f.providerOrgId === p4 && f.parityWarning !== null));

    // 4. HITL Override & Publish Top 3
    const overrideRes = await app.inject({
      method: 'POST',
      url: `/scoring/${challengeId}/override`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        proposalId: prop1Id,
        humanOverrideDelta: 1.5,
        reason: 'Confirmada experiencia directa en SAP B1 Service Layer durante auditoría técnica.',
        publishTop3: true,
      },
    });
    assert.equal(overrideRes.statusCode, 201);
    const published = overrideRes.json() as {
      hitlApproved: boolean;
      top3: Array<{ breakdown: { humanOverrideDelta: number } }>;
    };
    assert.equal(published.hitlApproved, true);
    assert.equal(published.top3[0]?.breakdown.humanOverrideDelta, 1.5);
  } finally {
    await app.close();
  }
});
