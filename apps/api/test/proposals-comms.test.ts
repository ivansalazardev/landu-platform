import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { signLanduJwt } from '../src/common/guards/jwt-auth.guard';
import { createApiApp } from '../src/main';

test('ProposalsModule rejects uninvited providers (403) and CommsModule sanitizes PII/contact leakage in Q&A', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const challengeId = crypto.randomUUID();
    const invitedOrgId = '10000000-0000-4000-8000-000000000001';
    const uninvitedOrgId = crypto.randomUUID();
    const clientOrgId = crypto.randomUUID();

    const adminToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'ops@landu.es',
      organizationId: crypto.randomUUID(),
      orgType: 'landu_internal',
      role: 'landu_admin',
    });

    const invitedToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'founders@kinetix-ops.es',
      organizationId: invitedOrgId,
      orgType: 'provider',
      role: 'provider_owner',
    });

    const uninvitedToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'outsider@agency.es',
      organizationId: uninvitedOrgId,
      orgType: 'provider',
      role: 'provider_owner',
    });

    const clientToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'coo@cliente.es',
      organizationId: clientOrgId,
      orgType: 'client',
      role: 'buyer_admin',
    });

    // 1. Invite only Kinetix Ops Lab
    const invRes = await app.inject({
      method: 'POST',
      url: '/proposals/invitations',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        challengeId,
        providerOrgIds: [invitedOrgId],
        windowBusinessDays: 5,
      },
    });
    assert.equal(invRes.statusCode, 201);

    const sampleProposal = {
      challengeId,
      architectureApproach:
        'Pipeline Python desplegado en Azure EU con extracción documental OCR/LLM y conector idempotente a SAP Business One.',
      milestonesPlan: [
        {
          number: 1,
          weightPct: 20,
          deliveryWeek: 2,
          binaryDeliverable: 'Arquitectura validada y acceso sandbox SAP B1.',
        },
        { number: 2, weightPct: 40, deliveryWeek: 5, binaryDeliverable: 'Pipeline OCR/LLM operativo en staging UE.' },
        { number: 3, weightPct: 30, deliveryWeek: 7, binaryDeliverable: 'Integración E2E y UAT aprobada por negocio.' },
        {
          number: 4,
          weightPct: 10,
          deliveryWeek: 8,
          binaryDeliverable: 'Producción 15 días estable y transferencia documental.',
        },
      ],
      fixedPriceEur: 26_000,
      estimatedHours: 350,
      monthlyRunCostEur: 190,
      teamAllocations: [
        { role: 'Tech Lead', namedProfile: 'Ana G.', yearsExperience: 9, dedicationPct: 40, hours: 120 },
        { role: 'AI Engineer', namedProfile: 'Luis P.', yearsExperience: 6, dedicationPct: 80, hours: 230 },
      ],
      verifiedCaseStudies: [
        'Automatización pedidos PDF -> SAP B1 en distribuidora 80 empleados.',
        'Extracción albaranes con precisión > 98% en fabricante industrial.',
      ],
      riskMatrixAndPlanB:
        'Si SAP B1 on-premise carece de Service Layer activa, desplegamos agente puente HTTPS en Hito 1.',
      deliveryWeeks: 8,
      warrantyWeeks: 8,
      acceptsEscrow: true,
      kickoffAvailableInDays: 7,
    };

    // 2. Uninvited provider MUST receive 403
    const forbiddenRes = await app.inject({
      method: 'POST',
      url: '/proposals',
      headers: { authorization: `Bearer ${uninvitedToken}` },
      payload: sampleProposal,
    });
    assert.equal(forbiddenRes.statusCode, 403);

    // 3. Invited provider submits 9-block proposal -> 201
    const okPropRes = await app.inject({
      method: 'POST',
      url: '/proposals',
      headers: { authorization: `Bearer ${invitedToken}` },
      payload: sampleProposal,
    });
    assert.equal(okPropRes.statusCode, 201);

    // 4. Q&A DLP strips email, phone, and URL before broadcast
    const qaRes = await app.inject({
      method: 'POST',
      url: '/comms/qa',
      headers: { authorization: `Bearer ${invitedToken}` },
      payload: {
        challengeId,
        questionText:
          '¿SAP B1 tiene Service Layer? Escríbeme a ventas@kinetix.es o +34 611 222 333 o https://kinetix.es',
      },
    });
    assert.equal(qaRes.statusCode, 201);
    const qaBody = qaRes.json() as { id: string; bodySanitized: string; dlpFlagged: boolean };
    assert.equal(qaBody.dlpFlagged, true);
    assert.ok(!qaBody.bodySanitized.includes('ventas@kinetix.es'));
    assert.ok(!qaBody.bodySanitized.includes('611 222 333'));
    assert.ok(!qaBody.bodySanitized.includes('https://kinetix.es'));

    // 5. Client answers and broadcasts to all invited providers
    const ansRes = await app.inject({
      method: 'POST',
      url: `/comms/qa/${qaBody.id}/answer`,
      headers: { authorization: `Bearer ${clientToken}` },
      payload: {
        answerText: 'SAP B1 10.0 FP2208 con Service Layer pendiente de habilitar en Hito 1.',
      },
    });
    assert.equal(ansRes.statusCode, 201);
    assert.equal((ansRes.json() as { broadcastToAllInvited: boolean }).broadcastToAllInvited, true);
  } finally {
    await app.close();
  }
});
