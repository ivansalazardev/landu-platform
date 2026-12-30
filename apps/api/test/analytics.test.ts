import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';
import { calculateErsScore } from '../src/modules/analytics/analytics.service';

test('calculateErsScore enforces deterministic ERS formula clamped [0, 100]', () => {
  const high = calculateErsScore({ delayPct: 4, changeOrderPct: 2, culpableDisputes: 0 });
  // 100 - (1.5*4 + 2.5*2 + 0) = 100 - 11 = 89
  assert.equal(high, 89);

  const penalized = calculateErsScore({ delayPct: 10, changeOrderPct: 8, culpableDisputes: 1 });
  // 100 - (15 + 20 + 25) = 40
  assert.equal(penalized, 40);

  const floor = calculateErsScore({ delayPct: 50, changeOrderPct: 40, culpableDisputes: 3 });
  assert.equal(floor, 0);
});

test('GET /analytics/benchmark returns strictly k-anonymous aggregates with zero PII and adjusts for unconfirmed API', async () => {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
    logger: false,
  });
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  try {
    const confirmedRes = await app.inject({
      method: 'GET',
      url: '/analytics/benchmark?erpSystem=SAP%20Business%20One&processType=erp_api_integration&apiConfirmed=true&targetWeeks=10',
    });
    assert.equal(confirmedRes.statusCode, 200);
    const confirmed = confirmedRes.json() as Record<string, unknown>;

    assert.equal(confirmed.kAnonymityMet, true);
    assert.equal(confirmed.aggregationLevel, 'exact_erp_process');
    assert.ok(Number(confirmed.sampleSize) >= 5);
    assert.equal(confirmed.hito1DiscoveryRecommended, false);
    assert.ok(Number(confirmed.estimatedLowEur) < Number(confirmed.estimatedMidEur));
    assert.ok(Number(confirmed.estimatedMidEur) < Number(confirmed.estimatedHighEur));

    // Strict zero-PII audit on public payload
    const rawJson = JSON.stringify(confirmed);
    for (const forbidden of ['organizationId', 'legalName', 'contactEmail', 'clientId', 'providerId', 'cif', '@']) {
      assert.equal(rawJson.includes(forbidden), false, `Forbidden PII token leaked: ${forbidden}`);
    }

    // Unconfirmed API triggers Hito 1 Discovery buffer (+12% & +1 week)
    const unconfirmedRes = await app.inject({
      method: 'GET',
      url: '/analytics/benchmark?erpSystem=SAP%20Business%20One&processType=erp_api_integration&apiConfirmed=false&targetWeeks=10',
    });
    assert.equal(unconfirmedRes.statusCode, 200);
    const unconfirmed = unconfirmedRes.json() as Record<string, unknown>;
    assert.equal(unconfirmed.hito1DiscoveryRecommended, true);
    assert.ok(Number(unconfirmed.estimatedMidEur) > Number(confirmed.estimatedMidEur));
    assert.equal(Number(unconfirmed.typicalWeeks), Number(confirmed.typicalWeeks) + 1);

    // Unknown ERP rolls up safely to process_cohort to preserve k-anonymity >= 5
    const fallbackRes = await app.inject({
      method: 'GET',
      url: '/analytics/benchmark?erpSystem=ERP%20Custom%20Legacy&processType=ocr_document_automation&apiConfirmed=true&targetWeeks=8',
    });
    assert.equal(fallbackRes.statusCode, 200);
    const fallback = fallbackRes.json() as Record<string, unknown>;
    assert.equal(fallback.kAnonymityMet, true);
    assert.equal(fallback.aggregationLevel, 'process_cohort');
    assert.ok(Number(fallback.sampleSize) >= 5);

    // ERS summary endpoint also strictly k-anonymous
    const ersRes = await app.inject({ method: 'GET', url: '/analytics/ers-summary' });
    assert.equal(ersRes.statusCode, 200);
    const ers = ersRes.json() as {
      kThreshold: number;
      categories: Array<{ sampleSize: number; kAnonymityMet: boolean }>;
    };
    assert.equal(ers.kThreshold, 5);
    assert.equal(ers.categories.length, 4);
    for (const cat of ers.categories) {
      assert.equal(cat.kAnonymityMet, true);
      assert.ok(cat.sampleSize >= 5);
    }

    // SQL views audit endpoint
    const viewsRes = await app.inject({ method: 'GET', url: '/analytics/views' });
    assert.equal(viewsRes.statusCode, 200);
    const views = viewsRes.json() as { views: Array<{ name: string; sql: string }> };
    assert.ok(views.views.some((v) => v.name === 'v_landu_ers_anonymized'));
    assert.ok(views.views.every((v) => v.sql.includes('HAVING COUNT(*) >= 5')));
  } finally {
    await app.close();
  }
});
