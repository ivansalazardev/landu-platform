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
  // Con el registro abierto, el formulario de proveedores da paso al de crear la cuenta.
  let abierto = false;
  await page.route('**/zona/registro/abierto', (r) => r.fulfill({ json: { abierto } }));
  for (const ruta of ['/', '/proveedores', '/registro', '/soluciones/pedidos-por-correo']) {
    abierto = ruta === '/registro';
    await page.goto(ruta);
    const info = page.locator('form .info-datos');
    await expect(info).toContainText('Responsable: Titular de Prueba');
    const politica = info.getByRole('link', { name: 'política de privacidad' });
    await expect(politica).toHaveAttribute('href', '/privacidad');
    // En otra pestaña: volver atrás dejaría el formulario vacío.
    await expect(politica).toHaveAttribute('target', '_blank');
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
    const enlace = zona.getByRole('link', { name: 'Privacidad' });
    await expect(enlace).toBeVisible();
    // Dentro de la tarjeta de la cuenta, sin tapar el menú.
    const [dentro, tarjeta] = [await enlace.boundingBox(), await zona.locator('.menu-tarjeta').boundingBox()];
    expect(dentro!.y, `${width}`).toBeGreaterThan(tarjeta!.y);
    expect(dentro!.y + dentro!.height, `${width}`).toBeLessThanOrEqual(tarjeta!.y + tarjeta!.height);
    expect(await defectos(zona), `${width}`).toEqual([]);
    await accesible(zona);
    await zona.getByRole('button', { name: /^Tu cuenta/ }).click();
  }
});
