import { expect, test, type Page } from '@playwright/test';
import { accesible, ANCHOS, defectos, entrarEnZona, landu, mesaDeLandu, vigilar } from './comun';

const revisar = async (page: Page, pantalla: string) => {
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `${pantalla} a ${width} px`).toEqual([]);
  }
  await accesible(page);
};

test('un reto entero: ficha anónima, propuestas evaluadas, comparación y elección', async ({ browser }) => {
  test.setTimeout(150_000);
  const { pide, sesion } = await landu();
  const marca = Date.now();
  const CLIENTE = `Conservas Ficticias ${marca}`;
  const EQUIPOS = [`Equipo Alfa ${marca}`, `Equipo Beta ${marca}`];
  const alta = async (nombre: string, parte: string) => {
    const { empresas } = await pide('/empresas', { nombre, parte });
    return empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  };
  const clienteId = await alta(CLIENTE, 'cliente');
  const equipos = [await alta(EQUIPOS[0]!, 'proveedor'), await alta(EQUIPOS[1]!, 'proveedor')];
  const TITULO = `Pedidos copiados a mano ${marca}`;

  // Landu prepara la ficha. No puede llevar el nombre del cliente.
  const mesa = await mesaDeLandu(browser, sesion);
  await mesa.getByRole('button', { name: 'Abrir un reto que no viene de la web' }).click();
  const ficha = mesa.getByRole('form', { name: 'Ficha del reto' });
  await ficha.getByLabel('Cliente').selectOption(clienteId);
  await ficha.getByLabel('Propuestas hasta').fill('2098-12-01');
  await ficha.getByLabel('Título').fill(TITULO);
  await ficha.getByLabel('Qué se quiere resolver').fill(`En ${CLIENTE} copiamos 80 pedidos al día.`);
  await ficha.getByLabel(/Zona amplia/).fill('Norte');
  await ficha.getByRole('button', { name: /Enviar al cliente/ }).click();
  await expect(mesa.locator('.aviso.mal')).toContainText('Quita el nombre de la empresa');
  await ficha.getByLabel('Qué se quiere resolver').fill('Cada día se copian 80 pedidos del correo al ERP.');
  await ficha.getByRole('button', { name: /Enviar al cliente/ }).click();
  await expect(ficha).toBeHidden();

  // El cliente la revisa y la publica.
  const cliente = await entrarEnZona(browser, pide, clienteId, 'Ana Prueba');
  const errores = vigilar(cliente);
  await cliente.getByRole('link', { name: /Revisar la ficha de tu reto/ }).click();
  await revisar(cliente, 'ficha por publicar');
  await cliente.getByRole('button', { name: /Publicar sin el nombre/ }).click();
  await expect(cliente.getByText(/Todavía no hay propuestas/)).toBeVisible();

  // Dos proveedores la encuentran, sin saber de quién es, y proponen.
  const paginas: Page[] = [];
  for (const [i, equipo] of equipos.entries()) {
    const p = await entrarEnZona(browser, pide, equipo, i ? 'Luis Prueba' : 'Marta Prueba');
    paginas.push(p);
    errores.push(...vigilar(p));
    await p.getByRole('link', { name: 'Retos', exact: true }).click();
    await p.getByRole('link', { name: new RegExp(TITULO) }).click();
    await expect(p.getByText('Cliente confidencial')).toBeVisible();
    expect(await p.content()).not.toContain(CLIENTE);
    await p.getByRole('button', { name: 'Preparar una propuesta' }).click();
    await p.getByLabel(/Qué haríais/).fill('Leemos cada correo y dejamos el pedido creado. Escríbeme a yo@example.com');
    await p.getByLabel('Nombre', { exact: true }).fill('Lectura en marcha');
    await p.getByLabel('Importe en euros, sin IVA').fill(i ? '4.000' : '12.000');
    await p.getByLabel('Fecha', { exact: true }).fill('2099-01-15');
    await p.getByLabel(/Se da por buena si/).fill('Lee 9 de cada 10 pedidos');
    await p.getByLabel(/Cuota al mes/).fill(i ? '100' : '');
    await p.getByRole('button', { name: 'Enviar a Landu' }).click();
    await expect(p.locator('.aviso.mal')).toContainText('Quita un correo');
    await p.getByLabel(/Qué haríais/).fill('Leemos cada correo y dejamos el pedido creado.');
    await p.getByRole('button', { name: 'Enviar a Landu' }).click();
    await expect(p.getByText('Landu la está evaluando')).toBeVisible();
  }
  await paginas[0]!.getByLabel('Tu pregunta').fill('¿Llegan también por teléfono?');
  await paginas[0]!.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(paginas[0]!.getByText(/Landu lo lee antes de pasarlo/)).toBeVisible();
  await revisar(paginas[0]!, 'reto del proveedor');
  await paginas[1]!.goto('/zona/retos');
  await revisar(paginas[1]!, 'lista del proveedor');

  // Al cliente no le llega nada hasta que Landu lo revisa.
  await cliente.reload();
  await expect(cliente.getByText(/Todavía no hay propuestas/)).toBeVisible();

  await mesa.reload();
  const enMesa = mesa.locator('details').filter({ hasText: TITULO }).first();
  await enMesa.getByRole('button', { name: 'Pasárselo' }).click();
  await expect(enMesa.getByRole('button', { name: 'Pasárselo' })).toBeHidden();
  await revisar(mesa, 'panel');
  // La pregunta llega antes que ninguna propuesta, y se puede contestar.
  await cliente.reload();
  const pregunta = cliente.getByRole('region', { name: 'Preguntas de Proveedor A' });
  await expect(pregunta).toContainText('¿Llegan también por teléfono?');
  await pregunta.getByLabel('Respuesta para Proveedor A').fill('No, solo por correo.');
  await pregunta.getByRole('button', { name: 'Enviar' }).click();
  await expect(pregunta).toContainText('Landu lo lee antes de pasarlo');
  await revisar(cliente, 'pregunta sin propuestas');
  for (const nombre of EQUIPOS) {
    const caja = enMesa.getByRole('article', { name: nombre });
    await caja.getByRole('button', { name: 'Presentar al cliente' }).click();
    await expect(caja.getByText('Presentada al cliente')).toBeVisible();
  }

  await cliente.goto('/zona');
  await cliente.getByRole('link', { name: /Comparar propuestas y elegir/ }).click();
  await expect(cliente.getByRole('heading', { name: '2 propuestas' })).toBeVisible();
  const [a, b] = [cliente.getByRole('article').nth(0), cliente.getByRole('article').nth(1)];
  await expect(a).toContainText('12.000 €');
  // 4.000 € y 12 meses de cuota de 100 €.
  await expect(b).toContainText('5.200 €');
  await expect(b).toContainText('El más bajo');
  const html = await cliente.content();
  for (const nombre of EQUIPOS) expect(html).not.toContain(nombre);
  await revisar(cliente, 'comparación');

  await b.getByRole('button', { name: /^Elegir/ }).click();
  await b.getByRole('button', { name: 'Sí, elegir' }).click();
  await expect(cliente.getByRole('button', { name: 'Aceptar el acuerdo' })).toBeVisible();
  await expect(cliente.getByText(`Con ${EQUIPOS[1]}`)).toBeVisible();

  // El elegido ve quién es. El otro, solo que se eligió otra.
  await paginas[1]!.goto('/zona');
  await paginas[1]!.getByRole('link', { name: /Leer y aceptar el acuerdo/ }).click();
  await expect(paginas[1]!.getByText(`Con ${CLIENTE}`)).toBeVisible();
  await paginas[0]!.goto('/zona/retos');
  await expect(paginas[0]!.getByText('Eligió otra propuesta')).toBeVisible();
  expect(await paginas[0]!.content()).not.toContain(CLIENTE);
  expect(errores).toEqual([]);
});

test('si Landu cierra un reto, el cliente lee por qué', async ({ browser }) => {
  const { pide } = await landu();
  const nombre = `Cliente de cierre ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const clienteId = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  const ficha = { titulo: 'Reto que no sigue', descripcion: 'Un reto de prueba que no sigue adelante.' };
  const { id } = await pide('/retos', {
    entranteId: null,
    clienteId,
    clienteNuevo: '',
    ficha: { ...ficha, alcance: '', sector: '', zona: '', presupuesto: '' },
    paraTodos: true,
    proponerAntes: '2098-12-01',
  });
  await pide(`/retos/${id}/acciones`, { tipo: 'cerrar', motivo: 'Ningún equipo encaja con este plazo.' });
  const page = await entrarEnZona(browser, pide, clienteId, 'Ana Prueba');
  await page.goto(`/zona/retos/${id}`);
  await expect(page.getByText('Ningún equipo encaja con este plazo.')).toBeVisible();
  await revisar(page, 'reto cerrado');
});

test('el cliente consulta ayudas por provincia', async ({ browser }) => {
  const { pide } = await landu();
  const nombre = `Cliente de ayudas ${Date.now()}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const id = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  const page = await entrarEnZona(browser, pide, id, 'Ana Prueba');
  await page.getByRole('link', { name: 'Ayudas' }).click();
  await page.getByLabel('Provincia').selectOption('Bizkaia');
  await expect(page.getByRole('status')).toHaveText(/ayudas?$/);
  await revisar(page, 'ayudas');
});
