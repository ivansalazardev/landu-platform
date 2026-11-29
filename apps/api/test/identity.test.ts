import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { signLanduJwt } from '../src/common/guards/jwt-auth.guard';
import { createApiApp } from '../src/main';

test('IdentityModule enforces JWT auth, multi-tenant 403 isolation, and RBAC KYB updates', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const adminOrgId = crypto.randomUUID();
    const adminToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'admin@landu.es',
      organizationId: adminOrgId,
      orgType: 'landu_internal',
      role: 'landu_admin',
    });

    // Unauthenticated call must fail with 401
    const unauthRes = await app.inject({
      method: 'GET',
      url: `/identity/organizations/${adminOrgId}`,
    });
    assert.equal(unauthRes.statusCode, 401);

    // Create Org A (client) and Org B (provider)
    const orgARes = await app.inject({
      method: 'POST',
      url: '/identity/organizations',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        type: 'client',
        legalName: 'Industrias Alfa S.A.',
        taxId: 'A11111111',
        countryCode: 'ES',
        employeeBand: '50-150',
      },
    });
    assert.equal(orgARes.statusCode, 201);
    const orgAId = (orgARes.json() as { organization: { id: string } }).organization.id;

    const orgBRes = await app.inject({
      method: 'POST',
      url: '/identity/organizations',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        type: 'provider',
        legalName: 'Kinetix Ops Lab S.L.',
        taxId: 'B22222222',
        countryCode: 'ES',
        employeeBand: '6-30',
      },
    });
    assert.equal(orgBRes.statusCode, 201);
    const orgBId = (orgBRes.json() as { organization: { id: string } }).organization.id;

    // Provider owner from Org B tries to read Org A -> MUST receive 403 Forbidden
    const providerToken = signLanduJwt({
      userId: crypto.randomUUID(),
      email: 'socio@kinetix.es',
      organizationId: orgBId,
      orgType: 'provider',
      role: 'provider_owner',
    });

    const crossTenantRes = await app.inject({
      method: 'GET',
      url: `/identity/organizations/${orgAId}`,
      headers: { authorization: `Bearer ${providerToken}` },
    });
    assert.equal(crossTenantRes.statusCode, 403);

    // Provider owner reading own Org B succeeds and activates RLS session
    const ownOrgRes = await app.inject({
      method: 'GET',
      url: `/identity/organizations/${orgBId}`,
      headers: { authorization: `Bearer ${providerToken}` },
    });
    assert.equal(ownOrgRes.statusCode, 200);
    assert.equal((ownOrgRes.json() as { rlsSessionActive: boolean }).rlsSessionActive, true);

    // Provider cannot self-approve KYB -> 403
    const selfKybRes = await app.inject({
      method: 'PATCH',
      url: `/identity/organizations/${orgBId}/kyb`,
      headers: { authorization: `Bearer ${providerToken}` },
      payload: { kybStatus: 'verified' },
    });
    assert.equal(selfKybRes.statusCode, 403);

    // Landu Admin approves KYB -> 200
    const adminKybRes = await app.inject({
      method: 'PATCH',
      url: `/identity/organizations/${orgBId}/kyb`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        kybStatus: 'verified',
        externalPspAccountId: 'acct_stripe_kinetix',
        rcInsuranceVerified: true,
        rcPolicyLimitEur: 500_000,
      },
    });
    assert.equal(adminKybRes.statusCode, 200);
    assert.equal((adminKybRes.json() as { kybStatus: string }).kybStatus, 'verified');
  } finally {
    await app.close();
  }
});
