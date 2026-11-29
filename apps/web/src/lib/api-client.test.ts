import assert from 'node:assert/strict';
import test from 'node:test';
import { ProviderOnboardingDtoSchema } from '@landu/contracts';
import { ApiClientError, landuApi } from './api-client';

test('apps/web imports @landu/contracts cleanly and exposes typed API client methods', () => {
  assert.equal(typeof landuApi.getHealth, 'function');
  assert.equal(typeof landuApi.applyFoundingPartner, 'function');
  assert.equal(typeof landuApi.generateBrief, 'function');
  assert.equal(typeof landuApi.getTop3Comparison, 'function');

  const err = new ApiClientError(403, 'Tenant forbidden');
  assert.equal(err.status, 403);
  assert.equal(err.name, 'ApiClientError');

  const check = ProviderOnboardingDtoSchema.safeParse({ teamSize: 3 });
  assert.equal(check.success, false);
});
