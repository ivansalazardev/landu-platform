import AxeBuilder from '@axe-core/playwright';
import { expect, request, type Browser, type Page } from '@playwright/test';
import { CLAVE_PRUEBA } from './playwright.config';

export const ANCHOS = [360, 768, 1280, 1920];

/** Apunta los errores de la página, incluidos los de React al arrancar en el navegador. */
export function vigilar(page: Page): string[] {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  return errores;
}

/** Lo que se sale de la pantalla y los textos aplastados en columnas demasiado estrechas. */
export const defectos = (page: Page) =>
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

export async function accesible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

const API = 'http://127.0.0.1:3201';

/** Se entra una vez por proceso: el servicio limita los intentos y las pruebas no tienen que gastarlos. */
let sesionLandu: Promise<string> | undefined;
async function entrarEnElPanel(): Promise<string> {
  const api = await request.newContext({ baseURL: API });
  const r = await api.post('/panel/entrar', { data: { clave: CLAVE_PRUEBA } });
  expect(r.ok(), await r.text()).toBe(true);
  return (await r.json()).sesion;
}

/** El panel de Landu, por el servicio. */
export async function landu() {
  const api = await request.newContext({ baseURL: API });
  const sesion = await (sesionLandu ??= entrarEnElPanel());
  const pide = async (ruta: string, data: object) => {
    const r = await api.post(`/panel/plataforma${ruta}`, { data, headers: { authorization: `Bearer ${sesion}` } });
    expect(r.ok(), await r.text()).toBe(true);
    return r.json();
  };
  return { pide, sesion };
}

/** Acepta las condiciones y salta la bienvenida, que tiene sus propias pruebas. */
export async function saltarBienvenida(page: Page): Promise<void> {
  await aceptarSiHaceFalta(page);
  const saltar = page.getByRole('button', { name: 'Ahora no' });
  const dentro = page.getByRole('navigation', { name: 'Tu zona' });
  await expect(saltar.or(dentro)).toBeVisible();
  if (await saltar.isVisible()) await saltar.click();
  await expect(dentro).toBeVisible();
}

export async function entrarEnZona(
  browser: Browser,
  pide: Awaited<ReturnType<typeof landu>>['pide'],
  empresa: string,
  persona: string,
  correo = '',
): Promise<Page> {
  const { enlace } = await pide(`/empresas/${empresa}/accesos`, { persona, correo });
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await page.goto(`/entrar#${enlace}`);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await saltarBienvenida(page);
  await expect(page.getByRole('heading', { name: `Hola, ${persona.split(' ')[0]}` })).toBeVisible();
  return page;
}

/** La primera persona de cada empresa acepta las condiciones; las demás entran directamente. */
export async function aceptarSiHaceFalta(page: Page): Promise<void> {
  const condiciones = page.getByRole('heading', { name: 'Antes de empezar' });
  await expect(condiciones.or(page.getByRole('heading', { name: /^Hola, / }))).toBeVisible();
  if (!(await condiciones.isVisible())) return;
  await page.getByRole('checkbox', { name: /acepto las condiciones/ }).check();
  await page.getByRole('button', { name: 'Aceptar y entrar' }).click();
}

export async function mesaDeLandu(browser: Browser, sesion: string): Promise<Page> {
  const mesa = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await mesa.addInitScript((s) => sessionStorage.setItem('landu-panel-sesion', s), sesion);
  await mesa.goto('/panel/plataforma');
  return mesa;
}

/** El enlace que ha llegado al buzón de esa persona. */
export async function enlaceDe(correo: string): Promise<string> {
  let enlace = '';
  await expect
    .poll(async () => {
      const carta = await (await fetch(`http://127.0.0.1:3205/?para=${encodeURIComponent(correo)}`)).text();
      enlace = /entrar#([\w-]{43})/.exec(carta)?.[1] ?? '';
      return enlace;
    })
    .not.toBe('');
  return enlace;
}
