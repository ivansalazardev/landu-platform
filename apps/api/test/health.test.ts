import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiApp } from '../src/main';
import { EnvSchema } from '../src/config/env';

test('GET /health returns 200 OK with EU residency metadata', async () => {
  process.env.NODE_ENV = 'test';
  const app = await createApiApp();

  try {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    assert.equal(response.statusCode, 200);
    const body = response.json() as {
      status: string;
      service: string;
      region: string;
      timestamp: string;
    };
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'landu-api');
    assert.equal(body.region, 'eu-central-1');
    assert.ok(Date.parse(body.timestamp) > 0);
  } finally {
    await app.close();
  }
});

test('EnvSchema validates PORT bounds and defaults safely', () => {
  const parsed = EnvSchema.parse({});
  assert.equal(parsed.PORT, 4000);
  assert.equal(parsed.DATA_RESIDENCY_REGION, 'eu-central-1');
  assert.throws(() => EnvSchema.parse({ PORT: 'not-a-port' }));
});
