import { expect, test } from '@playwright/test';
import { accesible, defectos } from './comun';
import { PUBLICAS } from './paginas';

const SECCIONES = ['Hoja de ejemplo', 'Licitaciones', 'Para proveedores'];

test.describe('en el móvil', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const ruta of Object.values(PUBLICAS)) {
    test(`${ruta} deja iniciar sesión sin abrir nada`, async ({ page }) => {
      await page.goto(ruta);
      const sesion = page.getByRole('banner').getByRole('link', { name: 'Iniciar sesión' });
      await expect(sesion).toBeInViewport({ ratio: 1 });
      await sesion.click();
      await expect(page).toHaveURL(/\/entrar$/);
    });
  }

  test('el menú enseña las secciones y lleva a ellas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });
    const cabecera = page.getByRole('banner');
    const boton = cabecera.getByRole('button', { name: 'Menú' });
    await expect(cabecera.getByRole('link', { name: 'Licitaciones' })).toBeHidden();
    await boton.click();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    for (const name of [...SECCIONES, 'Contar mi reto'])
      await expect(cabecera.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
    await accesible(page);
    expect(await defectos(page)).toEqual([]);
    await cabecera.getByRole('link', { name: 'Licitaciones' }).click();
    await expect(page).toHaveURL(/\/licitaciones$/);
  });

  test('el menú se cierra con Escape, al tocar fuera y al ir a otra parte de la página', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const boton = page.getByRole('button', { name: 'Menú' });
    const reto = page.getByRole('banner').getByRole('link', { name: 'Contar mi reto' });

    await boton.click();
    await page.keyboard.press('Escape');
    await expect(reto).toBeHidden();
    await expect(boton).toBeFocused();

    await boton.click();
    await page.mouse.click(180, 700);
    await expect(reto).toBeHidden();

    await boton.click();
    await reto.click();
    await expect(page).toHaveURL(/#tu-reto$/);
    await expect(reto).toBeHidden();
  });
});

for (const width of [320, 860, 861, 1280]) {
  test(`la cabecera cabe en una línea a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const cabecera = page.getByRole('banner');
    await expect(cabecera.getByRole('link', { name: 'Iniciar sesión' })).toHaveCount(1);
    expect((await cabecera.boundingBox())!.height).toBeLessThanOrEqual(70);
    expect(await defectos(page)).toEqual([]);
    for (const a of await cabecera.locator('a:visible').all())
      expect((await a.boundingBox())!.height, await a.innerText()).toBeLessThanOrEqual(46);
    if (width > 860) for (const name of SECCIONES) await expect(cabecera.getByRole('link', { name })).toBeVisible();
  });
}
