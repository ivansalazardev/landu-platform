import { expect, test } from '@playwright/test';
import { accesible, defectos, entrarEnZona, landu } from './comun';
import { PUBLICAS } from './paginas';

const LEGALES = ['/aviso-legal', '/privacidad', '/condiciones'];

test('los textos legales dicen quién responde y no dejan huecos sin completar', async ({ page }) => {
  for (const ruta of LEGALES) {
    await page.goto(ruta);
    const texto = await page.locator('main').innerText();
    expect(texto, ruta).toContain('Titular de Prueba');
    expect(texto, ruta).toContain('00000000T');
    expect(texto, ruta).toContain('Calle Inventada 1');
    expect(texto, ruta).not.toMatch(/\[|\]|pendiente de completar|Teléfono:/);
  }
});

test('cada formulario público dice antes de enviar quién trata los datos', async ({ page }) => {
  for (const ruta of ['/', '/proveedores']) {
    await page.goto(ruta);
    const info = page.locator('form .info-datos');
    await expect(info).toContainText('Responsable: Titular de Prueba');
    await expect(info.getByRole('link', { name: 'política de privacidad' })).toHaveAttribute('href', '/privacidad');
  }
});

test('visitar la web no avisa a ninguna otra', async ({ page }) => {
  const fuera: string[] = [];
  page.on('request', (r) => {
    const { protocol, hostname } = new URL(r.url());
    if (protocol.startsWith('http') && hostname !== '127.0.0.1') fuera.push(r.url());
  });
  for (const ruta of [...Object.values(PUBLICAS), '/entrar']) await page.goto(ruta, { waitUntil: 'networkidle' });
  expect(fuera).toEqual([]);
  await page.goto('/');
  const cargada = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
  });
  expect(cargada).toEqual(expect.arrayContaining(['Inter', 'Outfit']));
});

test('los textos legales están a mano al entrar y dentro de la zona', async ({ page, browser }) => {
  await page.goto('/entrar');
  await expect(page.getByRole('navigation', { name: 'Textos legales' }).getByRole('link')).toHaveCount(3);

  const { pide } = await landu();
  const nombre = `Legales de prueba ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const zona = await entrarEnZona(
    browser,
    pide,
    empresas.find((e: { nombre: string }) => e.nombre === nombre).id,
    'Ana',
  );
  for (const width of [360, 1280]) {
    await zona.setViewportSize({ width, height: 800 });
    await zona.getByRole('button', { name: /^Tu cuenta/ }).click();
    await expect(zona.getByRole('link', { name: 'Privacidad' })).toBeVisible();
    expect(await defectos(zona), `${width}`).toEqual([]);
    await accesible(zona);
    await zona.getByRole('button', { name: /^Tu cuenta/ }).click();
  }
});
