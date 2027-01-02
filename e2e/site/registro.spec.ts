import { expect, test, type Browser, type Page } from '@playwright/test';
import { aceptarSiHaceFalta, accesible, ANCHOS, defectos, enlaceDe, landu, mesaDeLandu, vigilar } from './comun';

const repasa = async (page: Page) => {
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `a ${width}`).toEqual([]);
    await accesible(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
};
const nueva = async (browser: Browser) => (await browser.newContext({ reducedMotion: 'reduce' })).newPage();

/** Rellena el formulario, abre el correo y entra. */
async function completar(page: Page, errores: string[], empresa: string, correo: string) {
  await page.getByLabel('Tu nombre', { exact: true }).fill('Ana Prueba');
  await page
    .getByLabel(/^Empresa/, { exact: false })
    .last()
    .fill(empresa);
  await page.getByLabel('Correo de trabajo').fill(correo);
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Mira tu correo' })).toBeVisible();
  await page.goto(`/entrar#${await enlaceDe(correo)}`);
  expect(errores).toEqual([]);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await aceptarSiHaceFalta(page);
  // Hasta que acepta, el servicio contesta 428 y el navegador lo apunta como error.
  errores.length = 0;
  await expect(page.getByRole('heading', { name: /^Hola, Ana/ })).toBeVisible();
}

test('un cliente se registra solo y llega a su primer reto', async ({ browser }) => {
  const page = await nueva(browser);
  const errores = vigilar(page);
  await page.goto('/entrar');
  await page.getByRole('link', { name: 'Crea tu cuenta' }).click();
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByText('Elige qué necesitas.')).toBeVisible();
  await expect(page.getByText('Revisa el correo: le falta algo.')).toBeVisible();
  await repasa(page);
  await page.getByRole('radio', { name: /Tengo un reto/ }).check();
  await completar(page, errores, `Cajas Solas ${Date.now()}`, `ana@cajas${Date.now()}.example`);
  await page.getByRole('radio', { name: 'Industria' }).check();
  await page.getByLabel('Provincia').selectOption('Bizkaia');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByRole('heading', { name: '¿Cuál es vuestro primer reto?' })).toBeVisible();
  expect(errores).toEqual([]);
});

test('un proveedor se registra solo y espera a que Landu le enseñe los retos', async ({ browser }) => {
  const page = await nueva(browser);
  const errores = vigilar(page);
  const empresa = `Equipo Solo ${Date.now()}`;
  await page.goto('/proveedores');
  await page.getByRole('link', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByRole('radio', { name: /Resuelvo retos/ })).toBeChecked();
  await completar(page, errores, empresa, `ana@equipo${Date.now()}.example`);
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await page.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Retos' }).click();
  const revision = page.getByRole('region', { name: 'Tu cuenta está en revisión' });
  await expect(revision).toBeVisible();
  await repasa(page);

  const { sesion } = await landu();
  const mesa = await mesaDeLandu(browser, sesion);
  const suya = mesa.getByRole('article', { name: empresa });
  await expect(suya).toContainText('Se ha registrado solo');
  await suya.getByRole('button', { name: 'Admitir' }).click();
  await expect(suya).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Abiertos para ti' })).toBeVisible();
  await expect(revision).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('con el registro cerrado se dice por dónde entrar', async ({ browser }) => {
  const page = await nueva(browser);
  await page.route('**/zona/registro/abierto', (r) => r.fulfill({ json: { abierto: false } }));
  await page.goto('/registro');
  await expect(page.getByRole('heading', { name: /Pronto podrás crear tu cuenta/ })).toBeVisible();
  await repasa(page);
});
