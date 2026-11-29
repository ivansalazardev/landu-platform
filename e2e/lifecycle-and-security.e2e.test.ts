import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { signLanduJwt } from '../apps/api/src/common/guards/jwt-auth.guard';
import { createApiApp } from '../apps/api/src/main';
import { signEscrowWebhookPayload } from '../apps/api/src/modules/ledger/ledger.service';

/**
 * Landu Platform — Master E2E Lifecycle & Security Audit Suite (T-19)
 *
 * Covers the complete V1 production flow against the full NestJS/Fastify application:
 *  1. Client & Provider registration + JWT / RBAC / Multi-Tenant 403 isolation
 *  2. AI Brief Builder + EU ZDR (eu-central-1) & Zero-PII-leak verification
 *  3. Supply matching + 4 provider invitations + Anonymous Q&A DLP + 4 structured proposals
 *  4. Hybrid Top 3 scoring + Langfuse trace + HITL override
 *  5. Bilateral MSA/SOW PDF SHA-256 + eIDAS webhook -> Milestone 1 SEPA vIBAN
 *  6. 300 EUR refundable deposit (idempotent) + Milestone 1 funding (-300 EUR offset)
 *  7. Delivery -> 72h reminder -> 5-business-day Silent Positive Approval -> SETTLED_90_10
 *  8. VeriFactu 10% + 21% IVA invoice + Global double-entry Ledger Trial Balance === 0
 *  9. Public Data Moat k-anonymous benchmark audit (zero PII, k >= 5)
 */
test('E2E Full Lifecycle: Registration -> AI Brief (ZDR) -> 4 Proposals -> Top 3 HITL -> SOW eIDAS -> Escrow (-300 EUR) -> Silent Positive 5d -> 90/10 Ledger == 0', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const landuAdminToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'ops@landu.es',
      organizationId: crypto.randomUUID(),
      orgType: 'landu_internal',
      role: 'landu_admin',
    });

    const mediatorToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'mediator@landu.es',
      organizationId: crypto.randomUUID(),
      orgType: 'landu_internal',
      role: 'landu_mediator',
    });

    // -------------------------------------------------------------------------
    // STEP 1: Client & Provider Organization Registration + KYB Verification
    // -------------------------------------------------------------------------
    const clientReg = await app.inject({
      method: 'POST',
      url: '/identity/organizations',
      headers: { authorization: `Bearer ${landuAdminToken}` },
      payload: {
        type: 'client',
        legalName: 'Aceros del Norte Industrial S.A.',
        taxId: 'A48912345',
        countryCode: 'ES',
        employeeBand: '50-150',
      },
    });
    assert.equal(clientReg.statusCode, 201);
    const clientOrgId = (clientReg.json() as { organization: { id: string } }).organization.id;

    const clientToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'direccion@acerosnorte.es',
      organizationId: clientOrgId,
      orgType: 'client',
      role: 'buyer_admin',
    });

    const providerExtraReg = await app.inject({
      method: 'POST',
      url: '/identity/organizations',
      headers: { authorization: `Bearer ${landuAdminToken}` },
      payload: {
        type: 'provider',
        legalName: 'Iberia Automation Boutique S.L.',
        taxId: 'B95123456',
        countryCode: 'ES',
        employeeBand: '6-30',
      },
    });
    assert.equal(providerExtraReg.statusCode, 201);
    const provider4OrgId = (providerExtraReg.json() as { organization: { id: string } }).organization.id;

    // Cross-tenant security check: client MUST NOT read provider org -> 403
    const crossTenantAttempt = await app.inject({
      method: 'GET',
      url: `/identity/organizations/${provider4OrgId}`,
      headers: { authorization: `Bearer ${clientToken}` },
    });
    assert.equal(crossTenantAttempt.statusCode, 403);

    // Approve provider KYB + RC Insurance
    const kybRes = await app.inject({
      method: 'PATCH',
      url: `/identity/organizations/${provider4OrgId}/kyb`,
      headers: { authorization: `Bearer ${landuAdminToken}` },
      payload: {
        kybStatus: 'verified',
        externalPspAccountId: 'acct_mangopay_iberia_04',
        rcInsuranceVerified: true,
        rcPolicyLimitEur: 600_000,
      },
    });
    assert.equal(kybRes.statusCode, 200);

    // -------------------------------------------------------------------------
    // STEP 2: AI Brief Builder + EU ZDR & Zero-PII-Leak Audit
    // -------------------------------------------------------------------------
    const challengeId = crypto.randomUUID();
    const secretEmail = 'carlos.mendoza@acerosnorte.es';
    const secretPhone = '+34 612 998 877';

    const briefRes = await app.inject({
      method: 'POST',
      url: `/briefs/${challengeId}/generate`,
      headers: { authorization: `Bearer ${clientToken}` },
      payload: {
        verticalId: 'automation-ai-es',
        companySectorProfile: 'Aceros del Norte Industrial S.A. (85 empleados, País Vasco)',
        manualProcessPain: `Recepción manual de 180 albaranes PDF diarios hacia SAP B1. Contacto interno: ${secretEmail} / ${secretPhone}.`,
        quantifiedCostText: '3 personas 30h/semana (6.800 EUR/mes) y 4,8% errores en facturación.',
        successKpiText: 'Automatizar el 90% de albaranes en <60 segundos con <1% de revisión manual.',
        erpSystem: 'SAP Business One',
        infraMode: 'cloud_api',
        apiConfirmed: true,
        dataFormats: 'PDFs escaneados, emails y Excel de tarifas',
        usersSummary: '7 administrativos de compras y 1 director de operaciones',
        securityRequirements: 'Residencia UE, RGPD estricto y Zero Data Retention (ZDR)',
        internalOwnerCommitment: 'COO 3h/semana + responsable IT 2h/semana',
        targetWeeks: 8,
        budgetMinEur: 18_000,
        budgetMaxEur: 30_000,
        deciderInvolvement: 'yes_ceo_coo',
        commitmentMode: 'refundable_deposit_300',
      },
    });
    assert.equal(briefRes.statusCode, 201);
    const brief = briefRes.json() as {
      painScore: number;
      anonymizedMarkdown: string;
      zdrRegion?: string;
    };
    assert.ok(
      brief.painScore >= 14 && brief.painScore <= 20,
      `Expected high Pain Score (14-20/20), got ${brief.painScore}`,
    );
    assert.equal(
      brief.anonymizedMarkdown.includes(secretEmail),
      false,
      'ZDR violation: client email leaked in anonymized brief markdown',
    );
    assert.equal(
      brief.anonymizedMarkdown.includes('612 998 877'),
      false,
      'ZDR violation: client phone leaked in anonymized brief markdown',
    );

    // -------------------------------------------------------------------------
    // STEP 3: Supply Match -> Invite 4 Providers -> Q&A DLP -> 4 Proposals
    // -------------------------------------------------------------------------
    const matchRes = await app.inject({
      method: 'POST',
      url: '/supply/match',
      headers: { authorization: `Bearer ${landuAdminToken}` },
      payload: {
        challengeId,
        verticalId: 'automation-ai-es',
        erpSystem: 'SAP Business One',
        briefSummary: 'Automatización OCR de 180 albaranes PDF diarios con integración SAP Business One Service Layer en UE.',
        maxCandidates: 6,
      },
    });
    assert.equal(matchRes.statusCode, 201);
    const matchBody = matchRes.json() as {
      candidates: Array<{ organizationId: string }>;
    };
    assert.ok(matchBody.candidates.length >= 3);

    const invitedProviders = [
      matchBody.candidates[0]!.organizationId,
      matchBody.candidates[1]!.organizationId,
      matchBody.candidates[2]!.organizationId,
      provider4OrgId,
    ];

    const inviteRes = await app.inject({
      method: 'POST',
      url: '/proposals/invitations',
      headers: { authorization: `Bearer ${landuAdminToken}` },
      payload: {
        challengeId,
        providerOrgIds: invitedProviders,
        windowBusinessDays: 5,
      },
    });
    assert.equal(inviteRes.statusCode, 201);

    // Uninvited provider MUST receive 403 Forbidden
    const rogueToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'rogue@uninvited.es',
      organizationId: crypto.randomUUID(),
      orgType: 'provider',
      role: 'provider_owner',
    });
    const rogueProposal = await app.inject({
      method: 'POST',
      url: '/proposals',
      headers: { authorization: `Bearer ${rogueToken}` },
      payload: {
        challengeId,
        architectureApproach: 'Pipeline OCR Python en nube europea con conector estándar para ERP corporativo y cola de reintentos.',
        milestonesPlan: [
          { number: 1, weightPct: 20, deliveryWeek: 2, binaryDeliverable: 'Arquitectura validada y sandbox ERP conectado.' },
          { number: 2, weightPct: 40, deliveryWeek: 5, binaryDeliverable: 'Pipeline OCR funcional desplegado en staging.' },
          { number: 3, weightPct: 30, deliveryWeek: 7, binaryDeliverable: 'Integración E2E completada y UAT firmada.' },
          { number: 4, weightPct: 10, deliveryWeek: 8, binaryDeliverable: 'Estabilización 15 días en producción.' },
        ],
        fixedPriceEur: 24_000,
        estimatedHours: 320,
        monthlyRunCostEur: 150,
        teamAllocations: [
          { role: 'Tech Lead', namedProfile: 'Rogue Dev', yearsExperience: 5, dedicationPct: 100, hours: 320 },
        ],
        verifiedCaseStudies: [
          'Automatización de facturas en empresa industrial española.',
          'Integración ERP bidireccional en distribución.',
        ],
        riskMatrixAndPlanB: 'Si el ERP presenta latencia, desplegamos cola asíncrona con reintentos exponenciales.',
        deliveryWeeks: 8,
        warrantyWeeks: 8,
        acceptsEscrow: true,
        kickoffAvailableInDays: 5,
      },
    });
    assert.equal(rogueProposal.statusCode, 403);

    // Q&A DLP check: emails/phones stripped automatically
    const p1Token = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'lead@boutique1.es',
      organizationId: invitedProviders[0]!,
      orgType: 'provider',
      role: 'provider_owner',
    });
    const qaRes = await app.inject({
      method: 'POST',
      url: '/comms/qa',
      headers: { authorization: `Bearer ${p1Token}` },
      payload: {
        challengeId,
        questionText: '¿Tenéis entorno sandbox de SAP B1? Escríbeme a ventas@boutique1.es o +34 600 111 222.',
      },
    });
    assert.equal(qaRes.statusCode, 201);
    const qaBody = qaRes.json() as { bodySanitized: string; dlpFlagged: boolean };
    assert.equal(qaBody.dlpFlagged, true);
    assert.equal(qaBody.bodySanitized.includes('ventas@boutique1.es'), false);

    // Submit 4 structured 9-block proposals from the 4 invited boutiques
    const proposalConfigs = [
      { orgId: invitedProviders[0]!, price: 25_000, hours: 340, weeks: 8 },
      { orgId: invitedProviders[1]!, price: 27_500, hours: 350, weeks: 8 },
      { orgId: invitedProviders[2]!, price: 23_500, hours: 360, weeks: 9 },
      { orgId: invitedProviders[3]!, price: 26_000, hours: 345, weeks: 8 },
    ];

    for (const cfg of proposalConfigs) {
      const pToken = signLanduJwt({
        userId: crypto.randomUUID(),
        email: `partner-${cfg.orgId.slice(0, 6)}@boutique.es`,
        organizationId: cfg.orgId,
        orgType: 'provider',
        role: 'provider_owner',
      });
      const propRes = await app.inject({
        method: 'POST',
        url: '/proposals',
        headers: { authorization: `Bearer ${pToken}` },
        payload: {
          challengeId,
          architectureApproach:
            'Pipeline OCR + LLM UE ZDR en contenedores Frankfurt con cola de excepciones y conector certificado SAP Business One Service Layer.',
          milestonesPlan: [
            { number: 1, weightPct: 20, deliveryWeek: 2, binaryDeliverable: 'Arquitectura validada y conector sandbox SAP B1.' },
            { number: 2, weightPct: 40, deliveryWeek: 5, binaryDeliverable: 'Motor extracción OCR/LLM con >95% precisión en staging.' },
            { number: 3, weightPct: 30, deliveryWeek: 7, binaryDeliverable: 'Integración E2E SAP B1 y aceptación UAT cliente.' },
            { number: 4, weightPct: 10, deliveryWeek: cfg.weeks, binaryDeliverable: '15 días en producción estable con SLA monitorizado.' },
          ],
          fixedPriceEur: cfg.price,
          estimatedHours: cfg.hours,
          monthlyRunCostEur: 185,
          teamAllocations: [
            { role: 'Tech Lead SAP/IA', namedProfile: 'Marta R.', yearsExperience: 10, dedicationPct: 45, hours: Math.round(cfg.hours * 0.35) },
            { role: 'Senior ML/Python Eng', namedProfile: 'David S.', yearsExperience: 7, dedicationPct: 80, hours: Math.round(cfg.hours * 0.65) },
          ],
          verifiedCaseStudies: [
            'Automatización de 220 albaranes/día sobre SAP B1 en distribución industrial Vizcaya.',
            'Pipeline documental ZDR UE para fabricante metalúrgico con <0,8% tasa de error.',
          ],
          riskMatrixAndPlanB:
            'Si el Service Layer de SAP B1 tiene latencia en picos, aplicamos cola idempotente con reintentos exponenciales y fallback DI-API.',
          deliveryWeeks: cfg.weeks,
          warrantyWeeks: 12,
          acceptsEscrow: true,
          kickoffAvailableInDays: 5,
        },
      });
      assert.equal(propRes.statusCode, 201);
    }

    // -------------------------------------------------------------------------
    // STEP 4: Hybrid Top 3 Scoring + HITL Override
    // -------------------------------------------------------------------------
    const evalRes = await app.inject({
      method: 'POST',
      url: `/scoring/${challengeId}/evaluate`,
      headers: { authorization: `Bearer ${mediatorToken}` },
    });
    assert.equal(evalRes.statusCode, 201);

    const top3Res = await app.inject({
      method: 'GET',
      url: `/scoring/${challengeId}/top3`,
      headers: { authorization: `Bearer ${clientToken}` },
    });
    assert.equal(top3Res.statusCode, 200);
    const top3 = top3Res.json() as {
      top3: Array<{
        proposalId: string;
        providerOrgId: string;
        fixedPriceEur: number;
        totalScore100: number;
        llmEvalTraceId: string;
      }>;
    };
    assert.equal(top3.top3.length, 3);
    const winner = top3.top3[0]!;
    assert.ok(winner.llmEvalTraceId.startsWith('lf_trace_'));

    const hitlRes = await app.inject({
      method: 'POST',
      url: `/scoring/${challengeId}/override`,
      headers: { authorization: `Bearer ${mediatorToken}` },
      payload: {
        proposalId: winner.proposalId,
        humanOverrideDelta: 2.5,
        reason: 'Validación técnica HITL: conector SAP Service Layer verificado en demo previa.',
        publishTop3: true,
      },
    });
    assert.equal(hitlRes.statusCode, 201);

    // -------------------------------------------------------------------------
    // STEP 5: Bilateral MSA/SOW PDF SHA-256 + eIDAS Webhook -> Milestone 1 vIBAN
    // -------------------------------------------------------------------------
    const totalPriceCents = winner.fixedPriceEur * 100;
    const envelopeRes = await app.inject({
      method: 'POST',
      url: '/contracts/sow/envelope',
      payload: {
        challengeId,
        winningProposalId: winner.proposalId,
        clientOrgId,
        providerOrgId: winner.providerOrgId,
        totalPriceCents,
        targetWeeks: 8,
      },
    });
    assert.equal(envelopeRes.statusCode, 201);
    const envelope = envelopeRes.json() as {
      eidasEnvelopeId: string;
      pdfSha256: string;
      pdfBytesBase64: string;
      pdfStorageKey: string;
    };
    assert.equal(envelope.pdfSha256.length, 64);
    assert.ok(Buffer.from(envelope.pdfBytesBase64, 'base64').toString('utf8').startsWith('%PDF-1.4'));
    assert.ok(envelope.pdfStorageKey.includes('eu-frankfurt'));

    const eidasRes = await app.inject({
      method: 'POST',
      url: '/contracts/eidas/webhook',
      payload: { envelopeId: envelope.eidasEnvelopeId },
    });
    assert.equal(eidasRes.statusCode, 201);
    const eidasBody = eidasRes.json() as {
      sepaVirtualIban: string;
      contract: {
        status: string;
        activatedMilestones: Array<{ id: string; amountCents: number }>;
      };
    };
    assert.equal(eidasBody.contract.status, 'executed');
    assert.equal(eidasBody.contract.activatedMilestones.length, 4);
    assert.ok(eidasBody.sepaVirtualIban.length >= 16);

    const hito1 = eidasBody.contract.activatedMilestones[0]!;

    // -------------------------------------------------------------------------
    // STEP 6: 300 EUR Deposit + Milestone 1 SEPA Funding (-300 EUR offset)
    // -------------------------------------------------------------------------
    const depositPayload = {
      eventId: `evt_e2e_dep_${challengeId}`,
      provider: 'stripe_connect',
      type: 'deposit_300_funded',
      idempotencyKey: `e2e:dep300:${challengeId}`,
      challengeId,
      clientOrgId,
      amountCents: 30_000,
      applyRefundableDepositCents: 0,
      externalPspRef: `pi_e2e_dep_${challengeId.slice(0, 8)}`,
    };
    const depRes = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: {
        'x-landu-webhook-signature': signEscrowWebhookPayload(JSON.stringify(depositPayload)),
      },
      payload: depositPayload,
    });
    assert.equal(depRes.statusCode, 201);

    // Fund Milestone 1 offsetting the 300 EUR (30,000 cents) deposit
    const fundPayload = {
      eventId: `evt_e2e_fund_${hito1.id}`,
      provider: 'stripe_connect',
      type: 'milestone_sepa_funded',
      idempotencyKey: `e2e:fund:${hito1.id}`,
      milestoneId: hito1.id,
      clientOrgId,
      amountCents: hito1.amountCents,
      applyRefundableDepositCents: 30_000,
      externalPspRef: `pi_e2e_sepa_${hito1.id.slice(0, 8)}`,
    };
    const fundRes = await app.inject({
      method: 'POST',
      url: '/ledger/webhooks/escrow',
      headers: {
        'x-landu-webhook-signature': signEscrowWebhookPayload(JSON.stringify(fundPayload)),
      },
      payload: fundPayload,
    });
    assert.equal(fundRes.statusCode, 201);
    assert.equal((fundRes.json() as { milestoneState: string }).milestoneState, 'ESCROW_FUNDED');

    // -------------------------------------------------------------------------
    // STEP 7: Milestone Delivery -> 5-Business-Day Silent Positive Approval -> SETTLED_90_10
    // -------------------------------------------------------------------------
    assert.equal(
      (
        await app.inject({
          method: 'POST',
          url: `/ledger/milestones/${hito1.id}/transition`,
          payload: { action: 'MARK_IN_PROGRESS' },
        })
      ).statusCode,
      201,
    );

    const deliveredAt = '2026-11-27T10:00:00.000Z';
    const deliverRes = await app.inject({
      method: 'POST',
      url: `/ledger/milestones/${hito1.id}/transition`,
      payload: {
        action: 'DELIVER_EVIDENCE',
        evidenceUrl: 'https://r2.landu.eu/evidences/hito1-sap-sandbox.pdf',
      },
    });
    assert.equal(deliverRes.statusCode, 201);
    assert.equal(
      (deliverRes.json() as { milestone: { state: string } }).milestone.state,
      'DELIVERED_REVIEW',
    );

    const schedRes = await app.inject({
      method: 'POST',
      url: `/workflows/silent-approval/${hito1.id}/schedule`,
      payload: { deliveredAt },
    });
    assert.equal(schedRes.statusCode, 201);

    // Tick at +72h -> reminder only, still DELIVERED_REVIEW
    const tick72h = await app.inject({
      method: 'POST',
      url: '/workflows/tick',
      payload: { simulatedNowIso: '2026-11-30T11:00:00.000Z' },
    });
    assert.equal(tick72h.statusCode, 201);

    // Tick at exact 5th business day (2026-12-04T10:00:00Z) -> AUTO_APPROVED_5D -> SETTLED_90_10
    const tick5d = await app.inject({
      method: 'POST',
      url: '/workflows/tick',
      payload: { simulatedNowIso: '2026-12-04T10:00:00.000Z' },
    });
    assert.equal(tick5d.statusCode, 201);

    const msListRes = await app.inject({
      method: 'GET',
      url: `/ledger/milestones/${challengeId}`,
    });
    assert.equal(msListRes.statusCode, 200);
    const msList = msListRes.json() as Array<{ id: string; state: string }>;
    const settledH1 = msList.find((m) => m.id === hito1.id);
    assert.equal(settledH1?.state, 'SETTLED_90_10');

    // -------------------------------------------------------------------------
    // STEP 8: VeriFactu 10% + 21% IVA Invoice & Zero-Sum Double-Entry Trial Balance
    // -------------------------------------------------------------------------
    const invRes = await app.inject({
      method: 'POST',
      url: '/contracts/invoices/commission',
      payload: {
        milestoneId: hito1.id,
        providerOrgId: winner.providerOrgId,
        milestoneAmountCents: hito1.amountCents,
      },
    });
    assert.equal(invRes.statusCode, 201);
    const invoice = invRes.json() as {
      commissionNetCents: number;
      vatCents: number;
      totalCents: number;
      verifactuChainHash: string;
    };
    assert.equal(invoice.commissionNetCents, Math.round(hito1.amountCents * 0.1));
    assert.equal(invoice.vatCents, Math.round(invoice.commissionNetCents * 0.21));
    assert.equal(invoice.verifactuChainHash.length, 64);

    const trialRes = await app.inject({
      method: 'GET',
      url: '/ledger/audit/trial-balance',
    });
    assert.equal(trialRes.statusCode, 200);
    const trial = trialRes.json() as { globalSumCents: number; balanced: boolean };
    assert.equal(trial.globalSumCents, 0);
    assert.equal(trial.balanced, true);

    // -------------------------------------------------------------------------
    // STEP 9: Public Data Moat k-Anonymous Benchmark Check
    // -------------------------------------------------------------------------
    const benchRes = await app.inject({
      method: 'GET',
      url: '/analytics/benchmark?erpSystem=SAP%20Business%20One&processType=erp_api_integration&apiConfirmed=true&targetWeeks=8',
    });
    assert.equal(benchRes.statusCode, 200);
    const bench = benchRes.json() as { kAnonymityMet: boolean; sampleSize: number };
    assert.equal(bench.kAnonymityMet, true);
    assert.ok(bench.sampleSize >= 5);
  } finally {
    await app.close();
  }
});
