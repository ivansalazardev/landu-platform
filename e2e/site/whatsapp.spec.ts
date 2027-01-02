import { expect, test } from '@playwright/test';
import { ANCHOS } from './comun';
import { PUBLICAS } from './paginas';

for (const ruta of Object.values(PUBLICAS)) {
  test(`${ruta} deja escribir a Landu por WhatsApp`, async ({ page }) => {
    await page.goto(ruta);
    const boton = page.getByRole('link', { name: 'Escríbenos por WhatsApp' });
    await expect(boton).toBeInViewport();
    await expect(boton).toHaveAttribute('href', /^https:\/\/wa\.me\/34600000000\?text=Hola/);
  });
}

for (const width of ANCHOS) {
  test(`el botón de WhatsApp no tapa los enlaces del pie a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/proveedores', { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const boton = (await page.locator('.whatsapp').boundingBox())!;
    for (const enlace of await page.locator('.pie a').all()) {
      const caja = (await enlace.boundingBox())!;
      expect(caja.y + caja.height).toBeLessThanOrEqual(boton.y);
    }
  });
}

test('el botón de WhatsApp no tapa la hoja que acompaña al formulario', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('#nombre').scrollIntoViewIfNeeded();
  const hoja = (await page.locator('.constructor > .hoja').boundingBox())!;
  const boton = (await page.locator('.whatsapp').boundingBox())!;
  expect(hoja.y).toBeLessThan(boton.y);
  expect(hoja.y + hoja.height).toBeLessThanOrEqual(boton.y);
});

test('al entrar en la zona privada no sale', async ({ page }) => {
  await page.goto('/entrar');
  await expect(page.locator('.whatsapp')).toHaveCount(0);
});
