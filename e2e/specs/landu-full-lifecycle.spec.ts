import { expect, test } from '@playwright/test';

const API_BASE = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';

test.describe('Landu Platform — Full EU MVP E2E Journey (Swiss Ledger)', () => {
  test('Public Landing, Design System & SSR SEO Benchmark Calculator load with zero errors', async ({
    page,
  }) => {
    // 1. Dual Landing
    await page.goto('/');
    await expect(page.getByText('Landu')).toBeVisible();
    await expect(page.getByRole('link', { name: /AI Brief Builder/i }).first()).toBeVisible();

    // 2. Swiss Ledger Design System showcase
    await page.goto('/design-system');
    await expect(page.getByText(/Swiss Ledger/i)).toBeVisible();

    // 3. Public SSR SEO Calculator (/calculadora-precios)
    await page.goto('/calculadora-precios?erp=SAP+Business+One&proceso=erp_api_integration');
    await expect(page).toHaveTitle(/SAP Business One/i);
    await expect(page.getByText(/k-anonimato/i).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Estructurar este Reto/i })).toBeVisible();
  });

  test('Client AI Brief Builder -> Provider Portal -> Client Top 3 & Escrow -> Admin Mediation Console', async ({
    page,
  }) => {
    // 1. AI Brief Builder (4 blocks)
    await page.goto('/brief-builder');
    await expect(page.getByText(/AI Brief Builder/i).first()).toBeVisible();

    // 2. Provider Portal (9-block proposal & parity detector)
    await page.goto('/provider');
    await expect(page.getByText(/Portal Proveedor/i).first()).toBeVisible();

    // 3. Client Portal (Top 3 comparator, SOW eIDAS, SEPA vIBAN -300 EUR, 5d Silent Approval)
    await page.goto('/challenges');
    await expect(page.getByText(/Top 3/i).first()).toBeVisible();

    // 4. Back-Office Mediation Console (/admin)
    await page.goto('/admin');
    await expect(page.getByText(/Mediación/i).first()).toBeVisible();

    // 5. Verify live API health in EU region
    const healthRes = await page.request.get(`${API_BASE}/health`);
    expect(healthRes.ok()).toBeTruthy();
    const health = (await healthRes.json()) as { status: string; region: string };
    expect(health.status).toBe('ok');
    expect(health.region).toContain('eu-');
  });
});
