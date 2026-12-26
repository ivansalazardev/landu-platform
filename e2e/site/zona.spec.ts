import { expect, request, test, type Browser, type Page } from '@playwright/test';
import { accesible, ANCHOS, defectos, vigilar } from './comun';
import { CLAVE_PRUEBA } from './playwright.config';

const API = 'http://127.0.0.1:3201';

async function landu() {
  const api = await request.newContext({ baseURL: API });
  const { sesion } = await (await api.post('/panel/entrar', { data: { clave: CLAVE_PRUEBA } })).json();
  const pide = async (ruta: string, data: object) => {
    const r = await api.post(`/panel/plataforma${ruta}`, { data, headers: { authorization: `Bearer ${sesion}` } });
    expect(r.ok(), await r.text()).toBe(true);
    return r.json();
  };
  return { pide, sesion: sesion as string };
}

/** Dos empresas inventadas con un proyecto de una entrega, sin aceptar. */
async function preparar() {
  const { pide, sesion } = await landu();
  const marca = Date.now();
  const alta = async (nombre: string, parte: string) => {
    const { empresas } = await pide('/empresas', { nombre: `${nombre} ${marca}`, parte });
    return empresas.find((e: { nombre: string }) => e.nombre === `${nombre} ${marca}`).id as string;
  };
  const clienteId = await alta('Cliente de prueba', 'cliente');
  const proveedorId = await alta('Equipo de prueba', 'proveedor');
  await pide('/proyectos', {
    titulo: 'Lectura de pedidos',
    resumen: 'Se copian a mano.',
    condiciones: 'Soporte de lunes a viernes.',
    clienteId,
    proveedorId,
    entregas: [{ titulo: 'Prueba real', importeCent: 600_000, vence: '2099-01-15', criterios: ['Lee el 90 %'] }],
  });
  const entrar = async (browser: Browser, empresa: string, persona: string): Promise<Page> => {
    const { enlace } = await pide(`/empresas/${empresa}/accesos`, { persona });
    const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
    await page.goto(`/entrar#${enlace}`);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('heading', { name: `Hola, ${persona.split(' ')[0]}` })).toBeVisible();
    return page;
  };
  return { clienteId, proveedorId, entrar, sesion };
}
const abrir = async (page: Page, pestana: string) => {
  await page.goto('/zona/proyectos');
  await page.getByRole('link', { name: /Lectura de pedidos/ }).click();
  await page.getByRole('navigation', { name: 'Partes del proyecto' }).getByRole('link', { name: pestana }).click();
};

test('sin sesión, la zona pide entrar', async ({ page }) => {
  await page.goto('/zona');
  await expect(page.getByRole('heading', { name: 'Entra con tu enlace' })).toBeVisible();
});

test('un proyecto entero: acuerdo, incidencia con mediación, entrega y valoraciones', async ({ browser }) => {
  test.setTimeout(90_000);
  const { clienteId, proveedorId, entrar, sesion } = await preparar();
  const cliente = await entrar(browser, clienteId, 'Ana Prueba');
  const equipo = await entrar(browser, proveedorId, 'Marta Prueba');

  for (const p of [cliente, equipo]) {
    await p.getByRole('link', { name: /Leer y aceptar el acuerdo/ }).click();
    await p.getByRole('button', { name: 'Aceptar el acuerdo' }).click();
    await expect(p.getByRole('button', { name: 'Aceptar el acuerdo' })).toBeHidden();
  }

  await abrir(equipo, 'Entregas y pagos');
  await equipo.getByLabel('Lee el 90 %').fill('Leídos 184 de 200');
  await equipo.getByRole('button', { name: 'Enviar la entrega' }).click();
  await expect(equipo.getByText('En revisión')).toBeVisible();

  // Con una incidencia abierta sobre la entrega no se puede pagar.
  await abrir(cliente, 'Incidencias');
  await cliente.getByRole('button', { name: 'Abrir una incidencia' }).click();
  await cliente.getByLabel('Sobre qué').selectOption('Prueba real');
  await cliente.getByLabel('Cuéntalo con un ejemplo').fill('Hoy no lee ninguno');
  await cliente.getByRole('button', { name: 'Abrir la incidencia' }).click();
  await expect(cliente.getByText('Sin contestar')).toBeVisible();
  await abrir(cliente, 'Entregas y pagos');
  await expect(cliente.getByRole('button', { name: /Aprobar y autorizar/ })).toBeDisabled();

  await abrir(equipo, 'Incidencias');
  await equipo.getByLabel('Tu respuesta').fill('Lo estamos mirando');
  await equipo.getByRole('button', { name: 'Contestar' }).click();
  await expect(equipo.getByLabel('Tu respuesta')).toHaveValue('');
  await abrir(cliente, 'Incidencias');
  await cliente.getByRole('button', { name: /pedir mediación/ }).click();
  await cliente.getByLabel('Qué sigue sin estar resuelto').fill('Sigue igual');
  await cliente.getByRole('button', { name: 'Pedir que medie Landu' }).click();
  await expect(cliente.getByText('Media Landu')).toBeVisible();
  await expect(cliente.getByLabel('Añadir algo más')).toBeVisible();

  const mesa = await (await browser.newContext()).newPage();
  await mesa.addInitScript((s) => sessionStorage.setItem('landu-panel-sesion', s), sesion);
  await mesa.goto('/panel/plataforma');
  const caso = mesa.getByRole('article').filter({ hasText: 'Sigue igual' }).first();
  await caso.getByLabel(/Salida que propones/).fill('Se arregla esta semana');
  await caso.getByRole('button', { name: 'Proponer' }).click();
  await expect(caso.getByText(/Has propuesto: Se arregla esta semana/)).toBeVisible();

  for (const p of [cliente, equipo]) {
    await abrir(p, 'Incidencias');
    await p.getByRole('button', { name: 'Aceptar esta salida' }).click();
    await expect(p.getByRole('button', { name: 'Aceptar esta salida' })).toBeHidden();
  }

  await abrir(cliente, 'Entregas y pagos');
  await cliente.getByRole('button', { name: /Aprobar y autorizar 6\.000/ }).click();
  await expect(cliente.getByText(/Aprobada por Ana Prueba/)).toBeVisible();

  const valorar = async (p: Page, puntos: number) => {
    await abrir(p, 'Valoración');
    await expect(p.getByRole('heading', { name: /¿Cómo ha ido/ })).toBeVisible();
    for (const r of await p.getByRole('radio', { name: new RegExp(`^${puntos}:`) }).all()) await r.check();
    await p.getByRole('radio', { name: 'Sí' }).check();
    await p.getByRole('button', { name: 'Enviar la valoración' }).click();
    await expect(p.getByRole('heading', { name: 'Tu valoración' })).toBeVisible();
  };
  await valorar(cliente, 4);
  await expect(cliente.getByText('Esperando la otra valoración')).toBeVisible();
  await valorar(equipo, 5);
  await expect(equipo.getByRole('heading', { name: /Lo que dice Cliente de prueba/ })).toBeVisible();

  await equipo.getByRole('link', { name: 'Reputación' }).click();
  await expect(equipo.getByText('1 valoración. Faltan 2 para que la vean los demás.')).toBeVisible();
  await expect(equipo.getByText('Has contestado en plazo 1 de 1')).toBeVisible();
  await cliente.getByRole('link', { name: 'Mi perfil' }).click();
  await cliente.getByRole('button', { name: /Marcar de confianza/ }).click();
  await expect(cliente.getByRole('heading', { name: 'Tus proveedores de confianza' })).toBeVisible();

  await cliente.getByRole('button', { name: 'Salir' }).click();
  await cliente.goto('/zona');
  await expect(cliente.getByRole('heading', { name: 'Entra con tu enlace' })).toBeVisible();
});

test('las pantallas de la zona se ven bien y se pueden usar con lector de pantalla', async ({ browser }) => {
  test.setTimeout(120_000);
  const { clienteId, proveedorId, entrar } = await preparar();
  for (const [empresa, persona] of [
    [clienteId, 'Ana Prueba'],
    [proveedorId, 'Marta Prueba'],
  ] as const) {
    const page = await entrar(browser, empresa, persona);
    const errores = vigilar(page);
    await page.getByRole('link', { name: /Leer y aceptar el acuerdo/ }).click();
    await page.getByRole('button', { name: 'Aceptar el acuerdo' }).click();
    await expect(page.getByRole('button', { name: 'Aceptar el acuerdo' })).toBeHidden();
    const proyecto = new URL(page.url()).pathname.replace(/\/acuerdo$/, '');
    const pestanas = ['', '/mensajes', '/acuerdo', '/entregas', '/incidencias', '/valoracion'].map((t) => proyecto + t);
    for (const ruta of ['/zona', '/zona/proyectos', '/zona/pagos', '/zona/perfil', ...pestanas]) {
      await page.goto(ruta, { waitUntil: 'networkidle' });
      for (const width of ANCHOS) {
        await page.setViewportSize({ width, height: 900 });
        expect(await defectos(page), `${ruta} a ${width} px`).toEqual([]);
      }
      await accesible(page);
    }
    expect(errores).toEqual([]);
  }
});
