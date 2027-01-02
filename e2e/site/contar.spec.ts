import { expect, test } from '@playwright/test';
import { accesible, ANCHOS, defectos, entrarEnZona, landu, vigilar } from './comun';

/** Un micrófono de mentira, que pita. Lo que «dice» lo pone el servicio de voz de las pruebas. */
test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

test('un cliente cuenta un reto hablando y con archivos', async ({ browser }) => {
  test.setTimeout(120_000);
  const { pide } = await landu();
  const nombre = `Cajas habladas ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const empresa = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  const ana = await entrarEnZona(browser, pide, empresa, 'Ana Prueba');
  const errores = vigilar(ana);
  const repasa = async () => {
    for (const width of ANCHOS) {
      await ana.setViewportSize({ width, height: 900 });
      expect(await defectos(ana), `${width}`).toEqual([]);
      await accesible(ana);
    }
    await ana.setViewportSize({ width: 1280, height: 900 });
  };
  const campo = ana.getByLabel('¿Qué os está costando tiempo o dinero?');
  const hablar = ana.getByRole('button', { name: 'Contarlo hablando' });

  // Una sola caja: el clip y el micrófono van dentro, debajo de lo que se escribe.
  const caja = ana.locator('.contar-caja');
  await expect(caja.getByLabel('¿Qué os está costando tiempo o dinero?')).toBeVisible();
  await expect(caja.getByRole('button', { name: 'Contarlo hablando' })).toBeVisible();
  await expect(caja.getByLabel('Añadir archivos o un audio')).toBeEnabled();
  await repasa();

  // Cancelar no manda nada. Parar lo deja escrito debajo de lo que ya había, para revisarlo.
  await campo.fill('En el almacén:');
  await hablar.click();
  await expect(ana.getByText(/El audio no se guarda/)).toBeVisible();
  await repasa();
  await ana.getByRole('button', { name: 'Cancelar' }).click();
  await expect(campo).toHaveValue('En el almacén:');
  // Con el teclado: la misma tecla que empieza, para. No tira lo dicho.
  await hablar.press('Enter');
  await expect(ana.getByRole('button', { name: 'Parar y escribirlo' })).toBeFocused();
  await expect(ana.getByText('0:01', { exact: true })).toBeVisible();
  await ana.keyboard.press('Enter');
  await expect(campo).toHaveValue('En el almacén:\nContamos las cajas a mano y siempre hay errores.');
  await expect(campo).toBeFocused();

  // De varios audios, el que falla se dice aunque los demás vayan bien.
  const elegir = ana.locator('.contar input[type=file]');
  await elegir.setInputFiles([
    { name: 'mudo.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('nada') },
    { name: 'bueno.mp3', mimeType: 'audio/mpeg', buffer: Buffer.alloc(400, 1) },
  ]);
  await expect(campo).toHaveValue(/errores\.\nContamos/);
  await expect(ana.locator('.contar').getByRole('alert')).toContainText('mudo.mp3: No se oye a nadie');
  // El navegador apunta la respuesta del servicio; no hay más fallos.
  expect(errores.splice(0)).toEqual([expect.stringContaining('422')]);

  // Archivos: el documento lo lee la IA; la foto solo se adjunta; uno que no vale se dice.
  await elegir.setInputFiles({ name: 'programa.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('x') });
  await expect(ana.locator('.contar').getByRole('alert')).toContainText('programa.exe');
  const lista = ana.getByRole('list', { name: 'Archivos del reto' });
  await elegir.setInputFiles([
    { name: 'recuento.csv', mimeType: 'text/csv', buffer: Buffer.from('pedido;cajas\n1;40') },
    { name: 'almacen.png', mimeType: 'image/png', buffer: Buffer.from('una foto') },
    { name: 'sobra.txt', mimeType: 'text/plain', buffer: Buffer.from('nada') },
  ]);
  await expect(lista.getByRole('listitem').filter({ hasText: 'recuento.csv' })).toContainText('La IA lo lee');
  await expect(lista.getByRole('listitem').filter({ hasText: 'almacen.png' })).toContainText('La IA no lo ve');
  await repasa();
  await ana.getByRole('button', { name: 'Quitar sobra.txt' }).click();
  await expect(lista.getByRole('listitem')).toHaveCount(2);

  // El asistente escribe el reto con todo, y al guardarlo los archivos quedan en la idea.
  const pregunta = ana.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/zona/asistente'));
  await ana.getByRole('button', { name: 'Escribir el reto por mí' }).click();
  expect((await pregunta).postDataJSON().documentos).toEqual([
    { nombre: 'recuento.csv', texto: expect.stringContaining('1 | 40') },
  ]);
  const panel = ana.getByRole('complementary', { name: 'Asistente de Landu' });
  await expect(panel.getByRole('button', { name: /^Quitar .* de este reto$/ })).toHaveCount(2);
  await repasa();
  await panel
    .getByRole('button', { name: /^Guardar/ })
    .first()
    .click();
  await expect(panel.getByText(/^Guardado/)).toBeVisible();
  await ana.goto('/zona/ideas');
  await ana.getByRole('link', { name: 'Las cajas se cuentan a mano' }).first().click();
  await expect(ana.getByRole('region', { name: 'Archivos' }).getByRole('listitem')).toHaveCount(2);
  expect(errores).toEqual([]);
});
