import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { StandardizedBriefSchema } from '@landu/core';
import {
  LlmGatewayService,
  type LlmProviderTransport,
  type LlmZdrCompletionRequest,
} from '../src/infrastructure/llm/llm-gateway.service';
import { BriefingService } from '../src/modules/briefing/briefing.service';
import { createApiApp } from '../src/main';

test('LlmGatewayService + BriefingService leak ZERO PII (company name, email, phone) to LLM provider and inject Hito 1 clause', async () => {
  const captured: LlmZdrCompletionRequest[] = [];
  const mockTransport: LlmProviderTransport = {
    async completeZdr(req) {
      captured.push(req);
      return {
        provider: 'mock-zdr-eu',
        model: 'mock-eu-model',
        region: 'eu-central-1',
        zeroDataRetention: true,
        traceId: 'lf_trace_mock_001',
        content: '{}',
      };
    },
  };

  const gateway = new LlmGatewayService(mockTransport);
  const service = new BriefingService(gateway);

  const challengeId = crypto.randomUUID();
  const result = await service.generateBrief(challengeId, {
    verticalId: 'automation-ai-es',
    companySectorProfile: 'Distribución Industrial España (78 empleados) — Aceros Norte S.A.',
    companyRealName: 'Aceros Norte S.A.',
    contactEmail: 'carlos.director@acerosnorte.es',
    contactPhone: '+34 612 998 877',
    manualProcessPain:
      'Recepción manual de 140 pedidos diarios PDF enviados a carlos.director@acerosnorte.es y grabados en SAP B1.',
    quantifiedCostText: '3 administrativos dedicando 28 h/semana (~6.200 EUR/mes) y 4,5% de errores.',
    successKpiText: 'Automatizar el 90% de pedidos PDF en < 90 segundos con < 1,5% revisión humana.',
    erpSystem: 'SAP Business One',
    infraMode: 'onprem_unknown',
    apiConfirmed: false,
    dataFormats: 'PDFs desestructurados + adjuntos de correo',
    usersSummary: '6 administrativos y 1 responsable de operaciones',
    securityRequirements: 'Alojamiento UE RGPD + inferencia ZDR',
    internalOwnerCommitment: 'Responsable de Operaciones (3h/sem)',
    targetWeeks: 8,
    budgetMinEur: 20_000,
    budgetMaxEur: 35_000,
    deciderInvolvement: 'yes_ceo_coo',
    commitmentMode: 'refundable_deposit_300',
  });

  // 1. Zero PII leaked in LLM prompt
  assert.equal(captured.length, 1);
  const prompt = captured[0]!.userPromptSanitized;
  assert.equal(captured[0]!.region, 'eu-central-1');
  assert.equal(captured[0]!.zeroDataRetention, true);
  assert.ok(!prompt.includes('Aceros Norte S.A.'), 'Company legal name leaked to LLM');
  assert.ok(!prompt.includes('carlos.director@acerosnorte.es'), 'Email leaked to LLM');
  assert.ok(!prompt.includes('612 998 877'), 'Phone leaked to LLM');

  // 2. Output conforms 100% to StandardizedBriefSchema + 4 milestones summing to 100%
  assert.doesNotThrow(() => StandardizedBriefSchema.parse(result.brief));
  assert.equal(result.painScore, 20);
  assert.equal(result.qualified, true);
  assert.equal(result.requiresHito1AssumptionClause, true);
  assert.ok(result.hito1AssumptionClause?.includes('Supuesto Técnico a Validar en Hito 1'));
  assert.equal(
    result.milestonesBlueprint.reduce((sum, m) => sum + m.weightPct, 0),
    100,
  );
  assert.ok(!result.anonymizedMarkdown.includes('Aceros Norte S.A.'));
  assert.ok(!result.anonymizedMarkdown.includes('carlos.director@acerosnorte.es'));
});

test('POST /briefs/:id/generate returns 201 and valid StandardizedBrief over Fastify HTTP', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();
  try {
    const id = crypto.randomUUID();
    const res = await app.inject({
      method: 'POST',
      url: `/briefs/${id}/generate`,
      payload: {
        verticalId: 'automation-ai-es',
        companySectorProfile: 'Ingeniería B2B (46 empleados)',
        manualProcessPain: 'Elaboración manual de ofertas técnicas comparando 18 tarifas PDF.',
        quantifiedCostText: '14 horas por presupuesto (~4.500 EUR/mes) y 25% ofertas perdidas.',
        successKpiText: 'Generar borrador técnico-económico preciso en < 45 minutos con IA.',
        erpSystem: 'Odoo Enterprise',
        infraMode: 'cloud_api',
        apiConfirmed: true,
        dataFormats: 'PDFs de pliegos y catálogos Excel',
        usersSummary: '8 ingenieros de estudios',
        securityRequirements: 'Confidencialidad comercial ZDR UE',
        internalOwnerCommitment: 'Director técnico 2h/sem',
        targetWeeks: 7,
        budgetMinEur: 15_000,
        budgetMaxEur: 25_000,
        deciderInvolvement: 'yes_ceo_coo',
        commitmentMode: 'agenda_lock',
      },
    });

    assert.equal(res.statusCode, 201);
    const body = res.json() as { painScore: number; brief: unknown; milestonesBlueprint: unknown[] };
    assert.ok(body.painScore >= 13);
    assert.equal(body.milestonesBlueprint.length, 4);
    assert.doesNotThrow(() => StandardizedBriefSchema.parse(body.brief));
  } finally {
    await app.close();
  }
});
