import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PAGINAS = ['/', '/hoja-ejemplo', '/oportunidades', '/panel'];
const ANCHOS = [360, 768, 1280, 1920];
const RETOS = ['tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro'];

/** Apunta los errores de la página, incluidos los de React al arrancar en el navegador. */
function vigilar(page: Page): string[] {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  return errores;
}

/** Lo que se sale de la pantalla y los textos aplastados en columnas demasiado estrechas. */
const defectos = (page: Page) =>
  page.evaluate(() => {
    const lista: string[] = [];
    const sobra = document.documentElement.scrollWidth - window.innerWidth;
    if (sobra > 0) lista.push(`la página se desplaza ${sobra} px hacia un lado`);
    for (const e of document.querySelectorAll<HTMLElement>('h1, h2, h3, p, li')) {
      const texto = e.innerText.trim();
      const ancho = e.getBoundingClientRect().width;
      if (texto.length > 60 && ancho > 2 && ancho < 150)
        lista.push(`«${texto.slice(0, 40)}» en ${Math.round(ancho)} px`);
    }
    return lista;
  });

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
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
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
