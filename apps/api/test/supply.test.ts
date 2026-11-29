import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiApp } from '../src/main';

test('POST /supply/match excludes unverified KYB/RC or zero-capacity boutiques and flags anti-burnout boost', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    // Register a new boutique (starts with kybEscrowStatus = pending -> must be excluded)
    const applyRes = await app.inject({
      method: 'POST',
      url: '/supply/founding-partners',
      payload: {
        legalName: 'Sin KYB Boutique S.L.',
        taxId: 'B99999991',
        city: 'Barcelona',
        contactEmail: 'hola@sinkyb.es',
        teamSize: 10,
        seniorRatio: 0.7,
        declaredBlendedRateEur: 70,
        rcPolicyLimitEur: 400_000,
        rcInsuranceVerified: true,
        verticalIds: ['automation-ai-es'],
        erpConnectors: ['SAP Business One'],
        quarterlyCapacitySlots: 2,
        capabilitiesSummary: 'Especialistas SAP Business One OCR PDF automatización industrial',
        references: [
          {
            clientCompanySector: 'Industria Cataluña',
            contactName: 'Marc V.',
            contactPhone: '+34 600 555 111',
            projectSummary: 'Proyecto automatización albaranes SAP B1.',
          },
          {
            clientCompanySector: 'Distribución Levante',
            contactName: 'Laura S.',
            contactPhone: '+34 600 555 222',
            projectSummary: 'Extracción pedidos PDF con IA UE.',
          },
        ],
        acceptsNonCircumvention18m: true,
        acceptsSuccessFee10Pct: true,
      },
    });
    assert.equal(applyRes.statusCode, 201);
    const pendingOrgId = (applyRes.json() as { organizationId: string }).organizationId;

    // Also set Nexo Industrial capacity to 0 -> must be excluded
    const capRes = await app.inject({
      method: 'PATCH',
      url: '/supply/founding-partners/10000000-0000-4000-8000-000000000002/audit',
      payload: { quarterlyCapacitySlots: 0 },
    });
    assert.equal(capRes.statusCode, 200);

    // Match for SAP Business One OCR PDF challenge
    const matchRes = await app.inject({
      method: 'POST',
      url: '/supply/match',
      payload: {
        verticalId: 'automation-ai-es',
        erpSystem: 'SAP Business One',
        briefSummary: 'Extracción OCR LLM pedidos PDF albaranes Python Azure EU SAP Business One',
        maxCandidates: 6,
      },
    });

    assert.equal(matchRes.statusCode, 201);
    const body = matchRes.json() as {
      eligibleCount: number;
      excludedCount: number;
      candidates: Array<{
        organizationId: string;
        erpConnectorMatch: boolean;
        antiBurnoutBoostApplied: boolean;
      }>;
    };

    assert.equal(body.eligibleCount, 2);
    assert.equal(body.excludedCount, 2);
    assert.ok(!body.candidates.some((c) => c.organizationId === pendingOrgId));
    assert.ok(
      !body.candidates.some(
        (c) => c.organizationId === '10000000-0000-4000-8000-000000000002',
      ),
    );
    assert.ok(body.candidates.every((c) => c.erpConnectorMatch));
    assert.ok(body.candidates.some((c) => c.antiBurnoutBoostApplied));
  } finally {
    await app.close();
  }
});
