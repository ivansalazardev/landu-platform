import { expect, test } from '@playwright/test';
import { accesible, ANCHOS, defectos, landu, mesaDeLandu, vigilar } from './comun';
import { PUBLICAS } from './paginas';

const PAGINAS = [...Object.values(PUBLICAS), '/panel', '/panel/plataforma', '/entrar'];
const RETOS = ['tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro'];

// Como está en producción: el registro, cerrado. Abierto se prueba en `registro.spec.ts`.
test.beforeEach(({ page }) => page.route('**/zona/registro/abierto', (r) => r.fulfill({ json: { abierto: false } })));

for (const ruta of PAGINAS) {
  for (const width of ANCHOS) {
    test(`${ruta} se ve bien a ${width} px`, async ({ page }, info) => {
      const errores = vigilar(page);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ruta, { waitUntil: 'networkidle' });
      await page.screenshot({ path: info.outputPath('pagina.png'), fullPage: true });
      expect(await defectos(page)).toEqual([]);
      expect(errores).toEqual([]);
    });
  }

  test(`${ruta} se puede usar con lector de pantalla y teclado`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(ruta, { waitUntil: 'networkidle' });
    await accesible(page);
  });
}

for (const reto of RETOS) {
  test(`una empresa envía un reto de tipo «${reto}» y queda guardado`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.check(`input[value=${reto}]`);
    await page.fill('#descripcion', 'Un reto de prueba con texto suficiente.');
    for (const cifra of await page.locator('.cifras input').all()) await cifra.fill('10');
    await page.selectOption('#sector', 'salud');
    await page.fill('#nombre', 'Ana');
    await page.fill('#empresa', 'Prueba SL');
    await page.fill('#email', 'ana@example.com');
    await page.check('#aceptaContacto');
    const [respuesta] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/retos') && r.request().method() === 'POST'),
      page.click('button[type=submit]'),
    ]);
    // El servicio solo contesta 201 después de guardar en la base de datos.
    expect(respuesta.status()).toBe(201);
  });
}

// Usa los retos que acaban de enviar las pruebas de arriba.
test('lo que se está escribiendo en la ficha de un reto se guarda al irse por el menú', async ({ browser }) => {
  const { sesion } = await landu();
  const mesa = await mesaDeLandu(browser, sesion);
  const texto = `Lo hacemos a mano ${Date.now()}`;
  for (const salida of ['De la web', 'Landu, web']) {
    await mesa.goto('/panel');
    await mesa.getByLabel('Descripción').fill(`${texto} ${salida}`);
    const guardado = mesa.waitForResponse((r) => r.request().method() !== 'GET' && r.ok());
    // Tras guardar, la página se va sola: hay que esperarla para no pisarle la salida.
    const fuera = mesa.waitForEvent('load');
    await mesa.getByRole('link', { name: salida }).click();
    await guardado;
    await fuera;
    await mesa.goto('/panel');
    await expect(mesa.getByLabel('Descripción')).toHaveValue(`${texto} ${salida}`);
  }
});

test('el vídeo no se mueve si la persona ha pedido menos movimiento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('de la lista de licitaciones a la ficha de Landu y al anuncio oficial', async ({ page }) => {
  await page.goto('/oportunidades');
  await expect(page).toHaveURL(/\/licitaciones$/);
  // La primera que Landu haya explicado, abierta o ya cerrada: la prueba no puede depender del día en que se pasa.
  const enlace = page
    .locator('.licitaciones > li', { hasText: 'Explicada por Landu' })
    .or(page.locator('section[aria-labelledby="cerradas"] li'))
    .locator('a')
    .first();
  const ruta = (await enlace.getAttribute('href'))!;
  await enlace.click();
  await expect(page).toHaveURL(new RegExp(`${ruta}$`));
  await expect(page.getByRole('heading', { name: 'Qué piden' })).toBeVisible();
  await expect(page.getByRole('link', { name: /anuncio oficial/ })).toHaveAttribute('href', /^https:/);
});

test('se buscan las licitaciones cargadas y su ficha no se abre a buscadores', async ({ page }) => {
  await page.goto('/licitaciones');
  await expect(page.getByText(/Ahora hay \d+ contratos públicos/)).toBeVisible();
  await expect(page.getByText('Desarrollo de software ya cerrado')).toHaveCount(0);
  const fichas = page.locator('.licitaciones > li');
  await expect(fichas).toHaveCount(20);
  await page.getByRole('button', { name: /Ver \d+ más/ }).click();
  expect(await fichas.count()).toBeGreaterThan(20);

  await page.getByLabel('Buscar').fill('aguas implantacion');
  await expect(page.getByRole('status')).toHaveText('1 licitación');
  await expect(page.getByLabel('Zona')).toContainText('Galicia');
  await page.getByLabel('Zona').selectOption('Madrid');
  await expect(page.getByRole('status')).toHaveText('0 licitaciones');
  await page.getByRole('button', { name: 'Ver todas' }).click();
  await page.getByLabel('Zona').selectOption('Galicia');
  await page.getByLabel('Buscar').fill('ERP');
  await page.getByRole('link', { name: /Implantación de un erp/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Implantación de un erp');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByRole('heading', { name: 'Qué piden' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /anuncio oficial/ })).toHaveAttribute('href', /^https:/);
  await accesible(page);
  expect(await defectos(page)).toEqual([]);
  // Una vencida se puede leer, pero dice que ya no admite ofertas.
  await page.goto('/licitaciones/desarrollo-software-ya-cerrado-90000002');
  await expect(page.getByText('Ya no admite ofertas')).toBeVisible();
});

test('un proveedor pide acceso y Landu lo recibe', async ({ page, browser }) => {
  const empresa = `Equipo nuevo ${Date.now()}`;
  await page.goto('/proveedores');
  await page.getByRole('button', { name: 'Pedir acceso' }).click();
  await expect(page.getByText('Necesitamos tu permiso para responderte.')).toBeVisible();
  await page.getByLabel('Empresa', { exact: true }).fill(empresa);
  await page.getByLabel('Tu nombre').fill('Marta Prueba');
  await page.getByLabel('Correo de trabajo').fill(`marta-${Date.now()}@example.com`);
  await expect(page.getByText('Elige dónde estáis.')).toBeVisible();
  await page.getByLabel('Dónde estás').selectOption('Bizkaia');
  await page.getByLabel('Años de experiencia').fill('9');
  await page.getByLabel(/Qué problemas/).fill('Leemos documentos y los pasamos al programa de gestión.');
  await page.getByLabel(/Podéis usar estos datos/).check();
  await page.getByRole('button', { name: 'Pedir acceso' }).click();
  await expect(page.getByText(/Recibido/)).toBeVisible();

  const { sesion } = await landu();
  const mesa = await mesaDeLandu(browser, sesion);
  await mesa.getByRole('article', { name: empresa }).getByRole('button', { name: 'Darle acceso' }).click();
  await expect(mesa.getByRole('article', { name: empresa })).toBeHidden();
  await expect(mesa.getByRole('listitem').filter({ hasText: empresa })).toContainText('9 años de experiencia');
});
