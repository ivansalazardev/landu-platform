import { expect, test } from '@playwright/test';
import { accesible, ANCHOS, defectos, vigilar } from './comun';

const PAGINAS = ['/', '/hoja-ejemplo', '/oportunidades', '/panel', '/panel/plataforma', '/entrar'];
const RETOS = ['tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro'];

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

test('el vídeo no se mueve si la persona ha pedido menos movimiento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});
