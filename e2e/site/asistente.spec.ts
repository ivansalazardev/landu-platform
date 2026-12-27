import { expect, test } from '@playwright/test';
import { accesible, defectos, entrarEnZona, landu, vigilar } from './comun';

test('el asistente está en las dos zonas, prepara y nunca envía por su cuenta', async ({ browser }) => {
  const { pide } = await landu();
  const marca = Date.now();
  const alta = async (nombre: string, parte: string) => {
    const { empresas } = await pide('/empresas', { nombre, parte });
    return empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  };
  const clienteId = await alta(`Cajas de prueba ${marca}`, 'cliente');
  const equipoId = await alta(`Equipo de cajas ${marca}`, 'proveedor');

  // Cliente: contar un reto nuevo.
  const cliente = await entrarEnZona(browser, pide, clienteId, 'Marta Prueba');
  const errores = vigilar(cliente);
  await cliente.getByRole('button', { name: 'Pregunta al asistente' }).click();
  const panel = cliente.getByRole('complementary', { name: 'Asistente de Landu' });
  await expect(panel.getByLabel('Escribe al asistente')).toBeFocused();
  await panel.getByRole('button', { name: 'Quiero contar un reto nuevo' }).click();
  await expect(panel.getByText('Te lo dejo escrito abajo.')).toBeVisible();
  // Solo enlaza a la zona: una dirección de fuera se queda en texto.
  await expect(panel.getByRole('link')).toHaveText(['Retos']);
  const texto = panel.getByLabel(/^Qué pasa/);
  await expect(panel.getByText('Cuántos pedidos preparáis al día')).toBeVisible();
  await expect(texto).toHaveValue(/3 de cada 100/);
  await texto.fill('Contamos a mano las cajas de cada pedido y fallan 5 de cada 100.');
  for (const width of [360, 768, 1280]) {
    await cliente.setViewportSize({ width, height: 800 });
    expect(await defectos(cliente), `${width}`).toEqual([]);
    await accesible(cliente);
  }
  // Cambiar de pantalla o cerrarlo no pierde lo escrito.
  await panel.getByRole('link', { name: 'Retos' }).click();
  await expect(cliente.getByRole('heading', { name: 'Retos', level: 1 })).toBeVisible();
  await cliente.keyboard.press('Tab');
  await panel.getByRole('button', { name: 'Cerrar el asistente' }).click();
  await cliente.getByRole('button', { name: 'Pregunta al asistente' }).click();
  await expect(texto).toHaveValue(/5 de cada 100/);
  // En el móvil tapa la pantalla: al seguir un enlace se aparta.
  await cliente.setViewportSize({ width: 360, height: 800 });
  await panel.getByRole('link', { name: 'Retos' }).click();
  await expect(panel).toBeHidden();
  // Lo corregido no se pierde al recargar.
  await cliente.reload();
  await cliente.getByRole('button', { name: 'Pregunta al asistente' }).click();
  await expect(texto).toHaveValue(/5 de cada 100/);
  // Al guardarlo se abre la idea, para elegir cómo se resuelve.
  await panel.getByRole('button', { name: 'Elegir cómo se resuelve' }).click();
  await expect(cliente.getByRole('heading', { name: '¿Cómo lo vais a resolver?' })).toBeVisible();
  expect(errores).toEqual([]);
  // En una pantalla ancha ya está abierto, sin quitar el foco de la página.
  await cliente.setViewportSize({ width: 1440, height: 900 });
  // Al recargar, la conversación sigue y no se puede enviar otra vez.
  await cliente.reload();
  await expect(panel.getByLabel('Escribe al asistente')).toBeVisible();
  await expect(panel.getByLabel('Escribe al asistente')).not.toBeFocused();
  await expect(panel.getByText(/^Guardado\. Elige en la pantalla/)).toBeVisible();
  await panel.getByLabel('Escribe al asistente').fill('Ahora falla');
  await panel.getByRole('button', { name: 'Preguntar' }).click();
  await expect(panel.getByRole('alert')).toContainText('Ahora mismo no puedo contestar');
  await expect(panel.getByLabel('Escribe al asistente')).toHaveValue('Ahora falla');

  // Proveedor: la propuesta queda rellena, a falta de precio y fecha.
  const ficha = { titulo: `Contar cajas ${marca}`, descripcion: 'Se cuentan a mano las cajas de cada pedido.' };
  const { id } = await pide('/retos', {
    entranteId: null,
    clienteId,
    clienteNuevo: '',
    ficha: { ...ficha, alcance: '', sector: '', zona: '', presupuesto: '' },
    paraTodos: false,
    proponerAntes: '2098-12-01',
  });
  await pide(`/retos/${id}/acciones`, { tipo: 'invitar', proveedorId: equipoId });
  await cliente.goto(`/zona/retos/${id}`);
  await cliente.getByRole('button', { name: 'Publicar sin el nombre de mi empresa' }).click();
  await expect(cliente.getByText('Buscando propuestas')).toBeVisible();

  const equipo = await entrarEnZona(browser, pide, equipoId, 'Luis Prueba');
  const suyo = equipo.getByRole('complementary', { name: 'Asistente de Landu' });
  await equipo.getByRole('button', { name: 'Pregunta al asistente' }).click();
  await suyo.getByLabel('Escribe al asistente').fill('Prepara la propuesta del reto de las cajas');
  await equipo.keyboard.press('Enter');
  await suyo.getByRole('button', { name: 'Revisarla y completarla' }).click();
  await expect(equipo.getByLabel(/Qué haríais/)).toHaveValue(/Una cámara cuenta/);
  await expect(equipo.getByLabel(/Se da por buena si/)).toHaveValue('Cuenta bien 99 de cada 100 cajas');
  await expect(equipo.getByLabel('Importe en euros, sin IVA')).toHaveValue('');
  expect(await defectos(equipo)).toEqual([]);
  await accesible(equipo);
  await equipo.getByLabel('Importe en euros, sin IVA').fill('4.000');
  await equipo.getByLabel('Fecha', { exact: true }).fill('2099-01-15');
  // Otro borrador cambia los textos, no lo que ya ha puesto la persona. Y contestar no le quita el sitio al teclado.
  await suyo.getByLabel('Escribe al asistente').fill('Otra propuesta más corta');
  await equipo.keyboard.press('Enter');
  await equipo.getByLabel(/Un trabajo parecido/).fill('Uno para una bodega.');
  await suyo.getByRole('button', { name: 'Revisarla y completarla' }).nth(1).click();
  await expect(equipo.getByLabel('Importe en euros, sin IVA')).toHaveValue('4.000');
  await expect(equipo.getByLabel('Fecha', { exact: true })).toHaveValue('2099-01-15');
  await expect(equipo.getByLabel(/Un trabajo parecido/)).toHaveValue('Uno para una bodega.');
  await equipo.getByRole('button', { name: 'Enviar a Landu' }).click();
  await expect(equipo.getByText('Landu la está evaluando')).toBeVisible();
});
