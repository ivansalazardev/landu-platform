import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import robotsParser from 'robots-parser';
import { PRIVADAS, PUBLICAS } from './paginas';

// Sin JavaScript: varios rastreadores de IA solo leen el HTML que llega del servidor.
test.use({ javaScriptEnabled: false });

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? '';
const APP = path.resolve(__dirname, '../../apps/site/src/app');
/** Los que buscan para responder. Los que recogen textos para entrenar modelos son otra decisión. */
const BUSCADORES = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];

const absoluta = (ruta: string) => new URL(ruta, SITIO).href;
const local = (url: string) => new URL(url).pathname;
const meta = (page: Page, nombre: string) =>
  page
    .locator(`meta[name="${nombre}"], meta[property="${nombre}"]`)
    .evaluateAll((m) => m.map((e) => e.getAttribute('content') ?? '').join(' '));

/** Lo que impide indexar, esté en la cabecera de la respuesta o en la página. */
async function abrir(page: Page, ruta: string) {
  const respuesta = await page.goto(ruta);
  return {
    estado: respuesta?.status(),
    robots: `${respuesta?.headers()['x-robots-tag'] ?? ''} ${await meta(page, 'robots')}`,
  };
}

async function leerRobots(page: Page) {
  const respuesta = await page.request.get('/robots.txt');
  expect(respuesta.status(), 'falta robots.txt').toBe(200);
  return robotsParser(absoluta('/robots.txt'), await respuesta.text());
}

async function leerMapa(page: Page) {
  const respuesta = await page.request.get('/sitemap.xml');
  expect(respuesta.status(), 'falta sitemap.xml').toBe(200);
  return [...(await respuesta.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!);
}

test.beforeAll(() => {
  if (!SITIO) throw new Error('Falta NEXT_PUBLIC_SITE_URL, también al compilar la web.');
});

test('cada página está declarada como pública o privada', () => {
  const rutas = fs
    .readdirSync(APP, { recursive: true, encoding: 'utf8' })
    .filter((f) => /(^|\/)page\.tsx$/.test(f))
    .map((f) => `/${path.dirname(f)}`.replace(/\/\([^)]+\)/g, '').replace(/^\/\.?$/, '') || '/');
  expect(rutas.sort()).toEqual([...Object.keys(PUBLICAS), ...Object.keys(PRIVADAS)].sort());
});

for (const [nombre, ruta] of Object.entries(PUBLICAS)) {
  test(`${nombre} se puede encontrar y citar`, async ({ page }) => {
    const { estado, robots } = await abrir(page, ruta);
    expect(estado).toBe(200);
    expect(robots).not.toMatch(/noindex|nosnippet|none/);

    // Largos orientativos: lo que suele caber en un resultado.
    const titulo = await page.title();
    expect(titulo.length, `título: ${titulo}`).toBeGreaterThanOrEqual(15);
    expect(titulo.length, `título: ${titulo}`).toBeLessThanOrEqual(70);
    const descripcion = await meta(page, 'description');
    expect(descripcion.length, `descripción: ${descripcion}`).toBeGreaterThanOrEqual(70);
    expect(descripcion.length, `descripción: ${descripcion}`).toBeLessThanOrEqual(200);

    await expect(page.locator('html')).toHaveAttribute('lang', /^es/);
    await expect(page.locator('h1')).toHaveCount(1);
    const canonica = await page.locator('link[rel=canonical]').getAttribute('href');
    expect(new URL(canonica ?? '').href).toBe(absoluta(ruta));
    expect(await meta(page, 'og:title'), 'título al compartir').not.toBe('');
    expect(await meta(page, 'og:image'), 'imagen al compartir').toMatch(/^https?:\/\//);

    const texto = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    expect(texto.length, 'texto que se lee sin JavaScript').toBeGreaterThan(500);
    const datos = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(datos.length, 'datos estructurados').toBeGreaterThan(0);
    for (const d of datos) expect(JSON.parse(d)['@context']).toMatch(/schema\.org/);

    const enlaces = await page
      .locator('a[href^="/"]')
      .evaluateAll((a) => [...new Set(a.map((e) => e.getAttribute('href')!.split('#')[0]!))].filter(Boolean));
    for (const enlace of enlaces) {
      expect((await page.request.get(enlace)).status(), `enlace a ${enlace}`).toBe(200);
    }
  });
}

test('la portada dice qué es Landu y cómo se llama la web', async ({ page }) => {
  await page.goto('/');
  for (const texto of [await page.title(), await page.locator('h1').innerText()]) {
    expect(texto).toMatch(/IA.*software.*datos/);
  }
  await expect(page.locator('main')).toContainText('Landu es un intermediario entre empresas');

  const datos = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  const web = datos['@graph'].find((d: { '@type': string }) => d['@type'] === 'WebSite');
  expect(web).toMatchObject({ name: 'Landu', url: absoluta('/') });
  const empresa = datos['@graph'].find((d: { '@type': string }) => d['@type'] === 'Organization');
  for (const imagen of [empresa.logo, await meta(page, 'og:image')]) {
    expect((await page.request.get(local(imagen))).status(), imagen).toBe(200);
  }
});

test('cada plan de la lista se lee entero sin JavaScript y dice que es orientativo', async ({ page }) => {
  await page.goto('/soluciones');
  const rutas = await page.locator('.planes a').evaluateAll((a) => a.map((e) => e.getAttribute('href')!));
  expect(rutas).toHaveLength(8);
  for (const ruta of rutas) {
    const { estado, robots } = await abrir(page, ruta);
    expect(estado, ruta).toBe(200);
    expect(robots, ruta).not.toMatch(/noindex/);
    expect((await page.title()).length, ruta).toBeLessThanOrEqual(70);
    expect((await meta(page, 'description')).length, ruta).toBeLessThanOrEqual(200);
    const principal = page.locator('main');
    await expect(principal).toContainText('El proyecto, por fases');
    await expect(principal).toContainText('son estimaciones de Landu');
    await expect(principal).toContainText('con datos inventados');
  }
});

test('la portada lleva a los planes desde donde se cuenta el reto', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.locator('#tu-reto').getByRole('link', { name: 'Ver cómo se resuelven otros retos' }),
  ).toHaveAttribute('href', '/soluciones');
});

test('títulos y descripciones no se repiten', async ({ page }) => {
  const vistos: string[] = [];
  for (const ruta of Object.values(PUBLICAS)) {
    await page.goto(ruta);
    vistos.push(await page.title(), await meta(page, 'description'));
  }
  expect(vistos.filter((v, i) => vistos.indexOf(v) !== i)).toEqual([]);
});

for (const [nombre, ruta] of Object.entries(PRIVADAS)) {
  test(`${nombre} no aparece en buscadores`, async ({ page }) => {
    expect((await abrir(page, ruta)).robots).toMatch(/noindex/);
    const mapa = (await leerMapa(page)).map(local);
    const raiz = nombre.split('/[')[0]!;
    expect(mapa.filter((r) => r === raiz || r.startsWith(`${raiz}/`))).toEqual([]);
    // Si robots.txt la bloqueara, el buscador no llegaría a leer el «noindex» y podría listarla igual.
    expect((await leerRobots(page)).isAllowed(absoluta(ruta), 'Googlebot')).toBe(true);
  });
}

test('robots.txt deja pasar a los buscadores y a los asistentes que citan', async ({ page }) => {
  const robots = await leerRobots(page);
  for (const bot of BUSCADORES) {
    for (const ruta of Object.values(PUBLICAS))
      expect(robots.isAllowed(absoluta(ruta), bot), `${bot} en ${ruta}`).toBe(true);
  }
  expect(robots.getSitemaps()).toContain(absoluta('/sitemap.xml'));
});

test('el mapa lleva todas las páginas públicas y solo las que se pueden indexar', async ({ page }) => {
  const mapa = await leerMapa(page);
  const direcciones = mapa.map((u) => new URL(u).href);
  for (const ruta of Object.values(PUBLICAS)) {
    await page.goto(ruta);
    // Una licitación vencida se conserva y lo dice, pero sale del mapa.
    const vencida = (await page.getByText('Ya no admite ofertas').count()) > 0;
    expect(direcciones.includes(absoluta(ruta)), `${ruta} en el mapa`).toBe(!vencida);
  }
  for (const url of mapa) {
    expect(url.startsWith(SITIO), url).toBe(true);
    const { estado, robots } = await abrir(page, local(url));
    expect(estado, url).toBe(200);
    expect(robots, url).not.toMatch(/noindex/);
  }
});

test('una dirección que no existe responde 404', async ({ page }) => {
  expect((await page.request.get('/esto-no-existe')).status()).toBe(404);
});
