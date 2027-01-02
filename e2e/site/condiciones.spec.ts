import { expect, test } from '@playwright/test';
import { accesible, ANCHOS, defectos, landu, vigilar } from './comun';

test('antes de usar la zona, un responsable acepta las condiciones por su empresa', async ({ browser }) => {
  const { pide } = await landu();
  for (const parte of ['cliente', 'proveedor']) {
    const nombre = `Condiciones ${parte} ${Date.now()}`;
    const { empresas } = await pide('/empresas', { nombre, parte });
    const empresa = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
    const entrar = async (persona: string) => {
      const { enlace } = await pide(`/empresas/${empresa}/accesos`, { persona, correo: '' });
      const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
      await page.goto(`/entrar#${enlace}`);
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      return page;
    };

    const ana = await entrar('Ana Prueba');
    await expect(ana.getByRole('heading', { name: 'Antes de empezar' })).toBeVisible();
    await expect(ana.getByText(/Landu cobra una comisión/)).toHaveCount(parte === 'proveedor' ? 1 : 0);
    for (const width of ANCHOS) {
      await ana.setViewportSize({ width, height: 900 });
      expect(await defectos(ana), `${width}`).toEqual([]);
      await accesible(ana);
    }
    // Otra pantalla de la zona tampoco se abre.
    await ana.goto('/zona/retos');
    await expect(ana.getByRole('heading', { name: 'Antes de empezar' })).toBeVisible();
    // La casilla no viene marcada, y sin ella no se acepta nada.
    const casilla = ana.getByRole('checkbox', { name: new RegExp(`Soy Ana Prueba.*${nombre}`) });
    await expect(casilla).not.toBeChecked();
    await ana.getByRole('button', { name: 'Aceptar y entrar' }).click();
    await expect(ana.getByRole('alert').filter({ hasText: 'Marca la casilla' })).toBeVisible();
    const [texto] = await Promise.all([
      ana.waitForEvent('popup'),
      ana.getByRole('link', { name: 'condiciones de uso' }).click(),
    ]);
    await expect(texto.getByRole('heading', { name: 'Condiciones de uso', level: 1 })).toBeVisible();
    await casilla.check();
    // Si no se puede salir, se dice: la sesión sigue abierta en este ordenador.
    await ana.route('**/zona/salir', (r) => r.abort());
    await ana.getByRole('button', { name: 'Salir' }).click();
    await expect(ana.getByText(/sigues dentro/)).toBeVisible();
    const errores = vigilar(ana);
    await ana.getByRole('button', { name: 'Aceptar y entrar' }).click();
    await expect(ana.getByRole('heading', { name: 'Retos', level: 1 })).toBeVisible();
    expect(errores).toEqual([]);

    // Ya no se pide más: ni al volver ni a otra persona de la misma empresa.
    await ana.goto('/zona');
    await expect(ana.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
    await expect((await entrar('Jon Prueba')).getByRole('heading', { name: 'Hola, Jon' })).toBeVisible();
  }
});

test('si la sesión termina con las condiciones delante, se puede volver a entrar', async ({ browser }) => {
  const { pide } = await landu();
  const nombre = `Condiciones sin sesión ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const empresa = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  const { enlace } = await pide(`/empresas/${empresa}/accesos`, { persona: 'Ana Prueba', correo: '' });
  const contexto = await browser.newContext({ reducedMotion: 'reduce' });
  const ana = await contexto.newPage();
  await ana.goto(`/entrar#${enlace}`);
  await ana.getByRole('button', { name: 'Entrar', exact: true }).click();
  await ana.getByRole('checkbox').check();
  await contexto.clearCookies();
  await ana.getByRole('button', { name: 'Aceptar y entrar' }).click();
  await expect(ana.getByRole('button', { name: 'Enviarme el enlace' })).toBeVisible();
});
