import { expect, test } from '@playwright/test';
import { accesible, ANCHOS, defectos, landu, vigilar } from './comun';

test('pedir un plan: llega por correo, se abre y Landu ve a quien quiere novedades', async ({ page, browser }) => {
  const errores = vigilar(page);
  const correo = `plan-${Date.now()}@x.example`;
  await page.goto('/soluciones/pedidos-por-correo');
  const enviar = page.getByRole('button', { name: 'Enviarme el plan' });
  await page.getByLabel('Tu correo').fill('ana');
  await enviar.click();
  await expect(page.getByText('Revisa el correo: le falta algo.')).toBeVisible();
  await page.getByLabel('Tu correo').fill(correo);
  await enviar.click();
  await expect(page.getByText(`Te lo enviamos a ${correo}`)).toBeVisible();

  let enlace = '';
  await expect(async () => {
    const carta = await (await fetch(`http://127.0.0.1:3205/?para=${encodeURIComponent(correo)}`)).text();
    enlace = /http:\/\/127\.0\.0\.1:3200(\/plan#[\w-]+)/.exec(carta)![1]!;
  }).toPass();
  await page.goto(enlace);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Copiamos cada pedido del correo a nuestro programa',
  );
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 800 });
    expect(await defectos(page), `${width}`).toEqual([]);
  }
  await accesible(page);
  const pdf = await page.request.get((await page.getByRole('link', { name: 'Abrir el PDF' }).getAttribute('href'))!);
  expect(pdf.headers()['content-type']).toContain('pdf');
  expect(pdf.headers()['x-robots-tag']).toBe('noindex');

  // El permiso se da aquí, con un gesto aparte, y se retira igual de fácil.
  await page.getByRole('button', { name: 'Quiero recibirlas' }).click();
  await expect(page.getByText('Hecho: te escribiremos con novedades.')).toBeVisible();

  const { sesion } = await landu();
  const mesa = await (await browser.newContext()).newPage();
  await mesa.addInitScript((s) => sessionStorage.setItem('landu-panel-sesion', s), sesion);
  await mesa.goto('/panel');
  await mesa.getByText(/^Quieren novedades/).click();
  await expect(mesa.getByText(correo)).toBeVisible();
  await accesible(mesa);

  await page.reload();
  await page.getByRole('button', { name: 'Darme de baja' }).click();
  await expect(page.getByText('Hecho: ya no te escribiremos con novedades.')).toBeVisible();
  await mesa.reload();
  await expect(mesa.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(mesa.getByText(correo)).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('si no se puede enviar, dice por qué en vez de darlo por enviado', async ({ page }) => {
  let respuesta = { status: 409, json: { message: 'Hoy ya no podemos enviar más planes.' } as object };
  await page.route('**:3201/planes', (r) => r.fulfill(respuesta));
  await page.goto('/soluciones/pedidos-por-correo');
  await page.getByLabel('Tu correo').fill('ana@x.example');
  const enviar = page.getByRole('button', { name: 'Enviarme el plan' });
  await enviar.click();
  await expect(page.getByText('Hoy ya no podemos enviar más planes.')).toBeVisible();
  respuesta = { status: 500, json: {} };
  await enviar.click();
  await expect(page.getByText('No hemos podido enviarlo. Prueba otra vez en un momento.')).toBeVisible();
});

test('si se corrige el enlace en la misma pestaña, se vuelve a intentar', async ({ page }) => {
  await page.route('**/planes/abrir', (r) => r.fulfill({ json: { plan: 'pedidos-por-correo', novedades: false } }));
  await page.goto('/plan');
  await expect(page.getByText('Este enlace ya no vale')).toBeVisible();
  await page.evaluate((h) => (location.hash = h), 'y'.repeat(43));
  await expect(page.getByRole('link', { name: 'Abrir el PDF' })).toBeVisible();
});

test('un enlace que no vale lo dice y ofrece volver a pedirlo', async ({ page }) => {
  for (const ruta of ['/plan', `/plan#${'x'.repeat(43)}`]) {
    await page.goto('/aviso-legal');
    await page.goto(ruta);
    await expect(page.getByText('Este enlace ya no vale o no está completo.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver todos los planes' })).toBeVisible();
  }
});
