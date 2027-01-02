import { expect, test, type Browser, type Page } from '@playwright/test';
import { aceptarSiHaceFalta, accesible, ANCHOS, defectos, landu, vigilar } from './comun';

/** Entra por primera vez y se queda en la bienvenida. */
async function estrenar(browser: Browser, parte: 'cliente' | 'proveedor', conCorreo = true): Promise<Page> {
  const { pide } = await landu();
  const nombre = `Estreno ${parte} ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte });
  const id = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  const correo = conCorreo ? `ana@${parte}${Date.now()}.example` : undefined;
  const { enlace } = await pide(`/empresas/${id}/accesos`, { persona: 'Ana Prueba', correo });
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await page.goto(`/entrar#${enlace}`);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  // Primero las condiciones; después, la bienvenida.
  await aceptarSiHaceFalta(page);
  await expect(page.getByRole('heading', { name: /^Hola, Ana/ })).toBeVisible();
  return page;
}
const repasa = async (page: Page) => {
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `a ${width}`).toEqual([]);
    await accesible(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
};

test('un cliente nuevo llega a contar su primer reto sin ayuda', async ({ browser }) => {
  const page = await estrenar(browser, 'cliente');
  const errores = vigilar(page);
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Elige el sector.')).toBeVisible();
  await page.getByRole('radio', { name: 'Industria' }).check();
  await page.getByLabel('Provincia').selectOption('Bizkaia');
  await expect(page.getByText(/ayudas? públicas? para vosotros/)).toBeVisible();
  await repasa(page);
  await page.getByRole('button', { name: 'Seguir' }).click();

  await expect(page.getByRole('heading', { name: '¿Cuál es vuestro primer reto?' })).toBeFocused();
  await repasa(page);
  const reto = page.getByLabel(/Qué os está costando/);
  await reto.fill('Los presupuestos tardan una semana en salir');
  // Mirar otros retos no hace perder lo escrito.
  const otra = page.waitForEvent('popup');
  await page.getByRole('link', { name: /Ver cómo se resuelven otros retos/ }).click();
  await expect((await otra).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(reto).toHaveValue('Los presupuestos tardan una semana en salir');
  await page.getByRole('button', { name: 'Escribir el reto por mí' }).click();
  // Sigue en el asistente, con lo que ha escrito.
  await expect(page.getByText(/Quiero proponer un reto: Los presupuestos/)).toBeVisible();

  // No vuelve a salir, y la guía ya cuenta lo hecho.
  await page.reload();
  const guia = page.getByRole('region', { name: 'Primeros pasos' });
  await expect(guia).toContainText('1 de 3');
  await expect(page.getByRole('button', { name: 'Ahora no' })).toHaveCount(0);
  await repasa(page);
  await guia.getByRole('link', { name: /Invita a tu equipo/ }).click();
  await expect(page.getByRole('heading', { name: 'Invitar a una persona' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Inicio' }).click();
  await guia.getByRole('button', { name: /Quitar/ }).click();
  await expect(guia).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Te toca a ti' })).toBeVisible();
  await expect(guia).toBeHidden();

  // Se puede volver a ver desde la cuenta, sin perder lo que estaba a medias.
  await page.getByLabel(/Qué os está costando/).fill('Un reto a medias');
  await page.getByRole('button', { name: /Tu cuenta/ }).click();
  await page.getByRole('button', { name: 'Cómo funciona' }).click();
  await expect(page.getByRole('heading', { name: 'Así funciona' })).toBeVisible();
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
  await expect(page.getByLabel(/Qué os está costando/)).toHaveValue('Un reto a medias');
  expect(errores).toEqual([]);
});

test('un proveedor nuevo completa su perfil y ve qué hay para él', async ({ browser }) => {
  const page = await estrenar(browser, 'proveedor');
  const errores = vigilar(page);
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('Elige qué ofreces.')).toBeVisible();
  await repasa(page);
  await page.getByRole('radio', { name: 'Una empresa' }).check();
  await page.getByRole('radio', { name: 'Las dos cosas' }).check();
  await page.getByLabel('Dónde estás').selectOption('Madrid');
  await page.getByLabel('Años de experiencia').fill('9');
  await page.getByRole('button', { name: 'Seguir' }).click();

  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText(/Elige al menos una/)).toBeVisible();
  await page.getByRole('button', { name: 'Ciberseguridad' }).click();
  await page.getByRole('button', { name: 'Power BI' }).click();
  await page.getByRole('button', { name: 'Ciberseguridad' }).click();
  await expect(page.getByText(/licitaci(ón|ones) públicas? abiertas? para ti/)).toBeVisible();
  // Sin pulsar Intro: lo que queda escrito también se guarda.
  await page.getByLabel(/¿Algo más\?/).fill('Python, power bi');
  await repasa(page);
  await page.getByRole('button', { name: 'Seguir' }).click();

  await expect(page.getByRole('heading', { name: 'Ya puedes empezar' })).toBeFocused();
  await repasa(page);
  await page.getByRole('button', { name: /licitaciones para ti/ }).click();
  await expect(page.getByRole('heading', { name: 'Licitaciones', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Mi empresa' }).click();
  await expect(page.getByRole('region', { name: 'Tu perfil' }).locator('.fichas li')).toHaveText([
    'Power BI',
    'Python',
  ]);
  expect(errores).toEqual([]);
});

test('quien entra sin correo ve la bienvenida entera, y lo que quita no vuelve', async ({ browser }) => {
  const page = await estrenar(browser, 'cliente', false);
  await page.getByRole('radio', { name: 'Industria' }).check();
  await page.getByLabel('Provincia').selectOption('Bizkaia');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByRole('heading', { name: '¿Cuál es vuestro primer reto?' })).toBeVisible();
  await page.getByRole('button', { name: 'Lo cuento luego' }).click();
  const guia = page.getByRole('region', { name: 'Primeros pasos' });
  await guia.getByRole('button', { name: /Quitar/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ahora no' })).toHaveCount(0);
  await expect(guia).toHaveCount(0);
});

test('un proveedor repasa cómo funciona desde cualquier pantalla y apaga los avisos', async ({ browser }) => {
  const page = await estrenar(browser, 'proveedor');
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await expect(page.getByRole('region', { name: 'Primeros pasos' })).toBeVisible();
  await page.goto('/zona/proyectos');
  await page.getByRole('button', { name: /Tu cuenta/ }).click();
  await page.getByRole('button', { name: 'Cómo funciona' }).click();
  await page.getByRole('radio', { name: 'Freelance' }).check();
  await page.getByRole('radio', { name: 'Las dos cosas' }).check();
  await page.getByLabel('Dónde estás').selectOption('Madrid');
  await page.getByLabel('Años de experiencia').fill('9');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await page.getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByRole('button', { name: /^\d+ licitaciones/ })).toBeVisible();
  const avisar = page.getByLabel('Avisarme por correo de cada reto nuevo');
  await avisar.uncheck();
  await page.getByRole('button', { name: /Ver los retos/ }).click();
  await expect(page.getByRole('heading', { name: 'Retos', exact: true })).toBeVisible();
  await expect(avisar).not.toBeChecked();
});
