#!/usr/bin/env node
/**
 * Zero-dependency EU Production Smoke Test (Node 22).
 *
 * Usage:
 *   API_BASE_URL=https://api.landu.es WEB_BASE_URL=https://landu.es node e2e/smoke-prod-eu.mjs
 */
import assert from 'node:assert/strict';

const API_BASE = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';
const WEB_BASE = process.env.WEB_BASE_URL ?? 'http://127.0.0.1:3000';

async function checkJson(url, validator) {
  const res = await fetch(url);
  assert.equal(res.status, 200, `Expected 200 for ${url}, got ${res.status}`);
  const data = await res.json();
  validator(data);
  console.log(`  [PASS] GET ${url}`);
}

async function checkHtml(url, requiredSnippets) {
  const res = await fetch(url);
  assert.equal(res.status, 200, `Expected 200 for ${url}, got ${res.status}`);
  const html = await res.text();
  for (const snippet of requiredSnippets) {
    assert.ok(html.includes(snippet), `Expected "${snippet}" in HTML of ${url}`);
  }
  console.log(`  [PASS] SSR ${url}`);
}

async function main() {
  console.log(`\nRunning Landu EU Production Smoke Test`);
  console.log(`  API: ${API_BASE}`);
  console.log(`  WEB: ${WEB_BASE}\n`);

  // 1. API health + EU region + k-anonymous Data Moat benchmark
  await checkJson(`${API_BASE}/health`, (body) => {
    assert.equal(body.status, 'ok');
    assert.ok(String(body.region).startsWith('eu-'), `Expected EU region, got ${body.region}`);
  });

  await checkJson(
    `${API_BASE}/analytics/benchmark?erpSystem=SAP%20Business%20One&processType=erp_api_integration&apiConfirmed=true&targetWeeks=8`,
    (body) => {
      assert.equal(body.kAnonymityMet, true);
      assert.ok(body.sampleSize >= 5);
    },
  );

  // 2. All 7 Next.js SSR / Static Routes
  const routes = [
    ['/', ['Landu', 'AI Brief Builder']],
    ['/design-system', ['Swiss Ledger', 'Landu']],
    ['/brief-builder', ['AI Brief Builder']],
    ['/challenges', ['Top 3']],
    ['/provider', ['Portal Proveedor']],
    ['/admin', ['Mediaci']],
    ['/calculadora-precios?erp=SAP+Business+One&proceso=erp_api_integration', ['SAP Business One', 'application/ld+json']],
  ];

  for (const [path, snippets] of routes) {
    await checkHtml(`${WEB_BASE}${path}`, snippets);
  }

  console.log('\nAll EU Production Smoke Checks PASSED!\n');
}

main().catch((err) => {
  console.error('\nSmoke test FAILED:', err);
  process.exit(1);
});
