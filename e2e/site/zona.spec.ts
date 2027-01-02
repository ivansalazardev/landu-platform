import { expect, test, type Browser, type Page } from '@playwright/test';
import { accesible, ANCHOS, defectos, entrarEnZona, landu, mesaDeLandu, vigilar } from './comun';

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
  const entrar = (browser: Browser, empresa: string, persona: string, correo?: string) =>
    entrarEnZona(browser, pide, empresa, persona, correo);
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

  // Con una incidencia abierta sobre la entrega no se puede aprobar.
  await abrir(cliente, 'Incidencias');
  await cliente.getByRole('button', { name: 'Abrir una incidencia' }).click();
  await cliente.getByLabel('Sobre qué').selectOption('Prueba real');
  await cliente.getByLabel('Cuéntalo con un ejemplo').fill('Hoy no lee ninguno');
  await cliente.getByRole('button', { name: 'Abrir la incidencia' }).click();
  await expect(cliente.getByText('Sin contestar')).toBeVisible();
  await abrir(cliente, 'Entregas y pagos');
  await expect(cliente.getByRole('button', { name: /Aprobar entrega de/ })).toBeDisabled();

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
  await cliente.getByRole('button', { name: /Aprobar entrega de 6\.000/ }).click();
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

  await equipo.getByRole('link', { name: 'Mi empresa' }).click();
  await expect(equipo.getByText('1 valoración. Faltan 2 para que la vean los demás.')).toBeVisible();
  await equipo.getByRole('link', { name: 'Incidencias', exact: true }).click();
  await expect(equipo.getByText('Has contestado en plazo 1 de 1')).toBeVisible();
  await cliente.getByRole('link', { name: 'Mi empresa' }).click();
  await cliente.getByRole('link', { name: 'Proveedores', exact: true }).click();
  await cliente.getByRole('button', { name: /Marcar de confianza/ }).click();
  await expect(cliente.getByRole('heading', { name: 'Tus proveedores de confianza' })).toBeVisible();

  await cliente.getByRole('button', { name: 'Tu cuenta: Ana Prueba' }).click();
  await cliente.getByRole('button', { name: 'Salir' }).click();
  // Irse antes de que el servicio conteste cancela la petición y la sesión sigue abierta.
  await expect(cliente.getByRole('heading', { name: 'Entra con tu enlace' })).toBeVisible();
  await cliente.goto('/zona');
  await expect(cliente.getByRole('heading', { name: 'Entra con tu enlace' })).toBeVisible();
});

test('las pantallas de la zona se ven bien y se pueden usar con lector de pantalla', async ({ browser }) => {
  test.setTimeout(180_000);
  const { clienteId, proveedorId, entrar } = await preparar();
  for (const [id, persona, parte] of [
    [clienteId, 'Ana Prueba', 'cliente'],
    [proveedorId, 'Marta Prueba', 'proveedor'],
  ] as const) {
    const page = await entrar(browser, id, persona);
    const errores = vigilar(page);
    await page.getByRole('link', { name: /Leer y aceptar el acuerdo/ }).click();
    await page.getByRole('button', { name: 'Aceptar el acuerdo' }).click();
    await expect(page.getByRole('button', { name: 'Aceptar el acuerdo' })).toBeHidden();
    const proyecto = new URL(page.url()).pathname.replace(/\/acuerdo$/, '');
    const pestanas = ['', '/mensajes', '/acuerdo', '/entregas', '/incidencias', '/valoracion'].map((t) => proyecto + t);
    const apartados = ['', '/reputacion', '/incidencias', '/relaciones', ...(parte === 'cliente' ? ['/equipo'] : [])];
    const empresa = apartados.map((t) => `/zona/perfil${t}`);
    for (const ruta of [
      '/zona',
      '/zona/proyectos',
      '/zona/pagos',
      '/zona/retos',
      '/zona/avisos',
      ...empresa,
      ...pestanas,
    ]) {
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

test('la empresa cuenta lo suyo y las explicaciones salen solo al pedirlas', async ({ browser }) => {
  const { clienteId, entrar } = await preparar();
  const page = await entrar(browser, clienteId, 'Ana Prueba');
  const errores = vigilar(page);
  await page.getByRole('link', { name: 'Mi empresa' }).click();
  await expect(page.getByText('Cliente confidencial')).toBeVisible();
  await page.getByLabel('Sector').selectOption('Industria');
  await page.getByLabel('Provincia').selectOption('Bizkaia');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('link', { name: /ayudas? públicas? para vosotros/ }).click();
  await expect(page.getByLabel('Provincia')).toHaveValue('Bizkaia');
  await expect(page.getByLabel('Sector')).toHaveValue('industria');

  // Un compañero cambia los datos con esta página abierta: al volver, se edita sobre lo último.
  const cambio = await page.context().request.put('http://127.0.0.1:3201/zona/empresa', {
    data: { sector: 'salud', provincia: 'Madrid' },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(cambio.status()).toBe(204);
  await page.getByRole('link', { name: 'Mi empresa' }).click();
  await expect(page.getByRole('region', { name: 'Tu empresa' })).toContainText('Salud');
  await page.getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.getByLabel('Provincia')).toHaveValue('Madrid');
  // Entre pestañas el teclado sigue en la pestaña; desde un enlace que desaparece, va al contenido.
  const pestanas = page.getByRole('navigation', { name: 'Tu empresa' });
  await pestanas.getByRole('link', { name: 'Equipo' }).click();
  await expect(pestanas.getByRole('link', { name: 'Equipo' })).toBeFocused();
  await pestanas.getByRole('link', { name: 'Perfil' }).click();
  await page
    .getByRole('main')
    .getByRole('link', { name: /Tu camino a Top Landu/ })
    .click();
  await expect(page.getByRole('main')).toBeFocused();
  await page.goto('/zona/ideas/equipo');
  await expect(page.getByRole('heading', { name: 'Invitar a una persona' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Retos' }).click();
  const ayuda = page.getByRole('button', { name: 'Ayuda: Retos' });
  const texto = page.getByText('Lo sabrá solo el que elijas.');
  await expect(texto).toBeHidden();
  // Con el ratón, al pasar por encima; pulsar no la quita.
  await ayuda.hover();
  await expect(texto).toBeVisible();
  await ayuda.click();
  await expect(texto).toBeVisible();
  await page.mouse.move(600, 700);
  await expect(texto).toBeHidden();
  // Con el teclado, se abre y se cierra.
  await ayuda.press('Enter');
  await expect(texto).toBeVisible();
  await accesible(page);
  await page.keyboard.press('Escape');
  await expect(texto).toBeHidden();
  // En un móvil no se sale de la pantalla.
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/zona/perfil');
  await page.getByRole('button', { name: 'Ayuda: Tu empresa' }).press('Enter');
  await expect(page.getByText(/Solo lo veis vosotros y Landu/)).toBeVisible();
  expect(await defectos(page)).toEqual([]);
  expect(errores).toEqual([]);
});

test('un proveedor busca licitaciones sin salir de su zona y ve primero las suyas', async ({ browser }) => {
  const { proveedorId, clienteId, entrar } = await preparar();
  const page = await entrar(browser, proveedorId, 'Marta Prueba');
  const errores = vigilar(page);
  const menu = page.getByRole('navigation', { name: 'Tu zona' });
  // Sin decir qué sabe hacer, se ven todas.
  await menu.getByRole('link', { name: 'Licitaciones' }).click();
  await expect(page).toHaveURL(/\/zona\/licitaciones$/);
  await expect(page.getByRole('button', { name: /^Todas/ })).toHaveAttribute('aria-pressed', 'true');
  const filas = page.getByRole('main').locator('.lista > li');
  await expect(filas).toHaveCount(20);

  await page.getByRole('link', { name: 'Contar qué sé hacer' }).click();
  await page.getByLabel('Dónde estás').selectOption('Madrid');
  await page.getByLabel('Años de experiencia').fill('8');
  await page.getByLabel(/^Qué sabes hacer/).fill('Implantación de ERP');
  await page.getByRole('button', { name: 'Guardar mi perfil' }).click();
  await expect(page.getByText('8 años', { exact: true })).toBeVisible();

  // Las suyas salen en «Inicio» y la pantalla se abre por ellas.
  await menu.getByRole('link', { name: 'Inicio' }).click();
  await page
    .getByRole('region', { name: 'Licitaciones para ti' })
    .getByRole('link', { name: /^Ver las/ })
    .click();
  await expect(page.getByRole('button', { name: /^Para ti/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(filas.first()).toContainText('Por: Implantación de ERP');
  await page.getByLabel('Buscar').fill('aguas implantacion');
  await expect(filas).toHaveCount(1);
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `la lista a ${width} px`).toEqual([]);
  }
  await accesible(page);

  // La ficha también es de la zona. Al volver, la búsqueda sigue.
  await filas.getByRole('link').click();
  await expect(page).toHaveURL(/\/zona\/licitaciones\/.+/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Implantación de un erp');
  await expect(page.getByRole('link', { name: /anuncio oficial/ })).toHaveAttribute('href', /^https:/);
  await expect(menu).toBeVisible();
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `la ficha a ${width} px`).toEqual([]);
  }
  await accesible(page);
  await page.getByRole('link', { name: 'Todas las licitaciones' }).click();
  await expect(page.getByLabel('Buscar')).toHaveValue('aguas implantacion');
  expect(errores).toEqual([]);

  // Un cliente no las tiene en su zona.
  const cliente = await entrar(browser, clienteId, 'Ana Prueba');
  await cliente.goto('/zona/licitaciones');
  await expect(cliente.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
});

test('un proveedor guarda licitaciones y sabe cuándo se le avisará', async ({ browser }) => {
  const { proveedorId, entrar } = await preparar();
  const page = await entrar(browser, proveedorId, 'Marta Prueba', `marta${Date.now()}@equipo.example`);
  const errores = vigilar(page);
  await page.goto('/zona/licitaciones');
  const filas = page.getByRole('main').locator('.lista > li');
  await page.getByRole('button', { name: 'Guardadas 0' }).click();
  await expect(page.getByText(/Guarda las que te interesen/)).toBeVisible();

  // Desde la lista, con el marcador.
  await page.getByRole('button', { name: /^Todas/ }).click();
  await page.getByLabel('Buscar').fill('aguas implantacion');
  const marcador = filas.getByRole('button', { name: /^Guardar: Implantación de un erp/ });
  await marcador.click();
  await expect(marcador).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Guardadas 1' }).click();
  await expect(filas).toHaveCount(1);
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `las guardadas a ${width} px`).toEqual([]);
  }
  await accesible(page);

  // En la ficha se ve cuándo llegarán los avisos, y sigue guardada al volver a entrar.
  await filas.getByRole('link').click();
  await expect(page.getByText(/^Guardada\. Os avisamos por correo el .+ y el .+\.$/)).toBeVisible();
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `la ficha a ${width} px`).toEqual([]);
  }
  await accesible(page);
  await page.reload();
  await page.getByRole('button', { name: 'Quitar de guardadas' }).click();
  await expect(page.getByRole('button', { name: 'Guardar y avisarme' })).toBeVisible();
  await page.getByRole('link', { name: 'Todas las licitaciones' }).click();
  await expect(page.getByRole('button', { name: 'Guardadas 0' })).toBeVisible();
  expect(errores).toEqual([]);

  // Dos pulsaciones seguidas y un cambio de pantalla con la red lenta: no se pierde ninguna.
  await page.route('**/zona/licitaciones/**', async (r) => {
    if (r.request().method() === 'PUT') await new Promise((bien) => setTimeout(bien, 400));
    await r.continue();
  });
  for (const n of [0, 1])
    await filas
      .nth(n)
      .getByRole('button', { name: /^Guardar:/ })
      .click();
  await filas.nth(1).getByRole('link').click();
  await expect(page.getByText(/^Guardada\./)).toBeVisible();
  await page.getByRole('link', { name: 'Todas las licitaciones' }).click();
  await expect(page.getByRole('button', { name: 'Guardadas 2' })).toBeVisible();

  // Si falla, se dice cuál y no se queda marcada.
  await page.route('**/zona/licitaciones/**', (r) => (r.request().method() === 'PUT' ? r.abort() : r.continue()));
  await filas
    .nth(2)
    .getByRole('button', { name: /^Guardar:/ })
    .click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('No se ha podido guardar «');
  await expect(filas.nth(2).getByRole('button', { name: /^Guardar:/ })).toHaveAttribute('aria-pressed', 'false');
});

test('un acuerdo que no convence se cancela antes de empezar', async ({ browser }) => {
  const { clienteId, proveedorId, entrar } = await preparar();
  const cliente = await entrar(browser, clienteId, 'Ana Prueba');
  await abrir(cliente, 'Acuerdo');
  await cliente.getByRole('button', { name: 'No quiero seguir con este acuerdo' }).click();
  await cliente.getByLabel(/Por qué/).fill('Hemos cambiado de planes');
  await cliente.getByRole('button', { name: 'Cancelar el acuerdo' }).click();
  await expect(cliente.getByRole('heading', { name: 'Proyecto cancelado' })).toBeVisible();
  const equipo = await entrar(browser, proveedorId, 'Marta Prueba');
  await abrir(equipo, 'Acuerdo');
  await expect(equipo.getByText(/Hemos cambiado de planes/)).toBeVisible();
  await expect(equipo.getByRole('button', { name: 'Aceptar el acuerdo' })).toBeHidden();
});

test('cada persona elige qué correos recibe', async ({ browser }) => {
  const { proveedorId, entrar } = await preparar();
  const page = await entrar(browser, proveedorId, 'Marta Prueba', `marta${Date.now()}@correos.example`);
  await page.getByRole('button', { name: 'Tu cuenta: Marta Prueba' }).click();
  await page.getByRole('link', { name: 'Qué correos recibo' }).click();
  await expect(page).toHaveURL(/\/zona\/avisos$/);
  const mensajes = page.getByRole('checkbox', { name: 'Mensajes nuevos' });
  await expect(mensajes).toBeChecked();
  const guardado = page.waitForResponse((r) => r.url().endsWith('/ajustes') && r.status() === 204);
  await mensajes.uncheck();
  await guardado;
  await page.reload();
  await expect(mensajes).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Retos nuevos/ })).toBeChecked();
});

test('el menú se comprime, lo recuerda y en el móvil guarda el resto en «Más»', async ({ browser }) => {
  const { clienteId, entrar } = await preparar();
  const page = await entrar(browser, clienteId, 'Ana Prueba');
  await page.setViewportSize({ width: 1280, height: 800 });
  const menu = page.getByRole('navigation', { name: 'Tu zona' });
  const ancho = () => menu.evaluate((m) => m.getBoundingClientRect().width);
  expect(await ancho()).toBeGreaterThan(200);

  await page.getByRole('button', { name: 'Comprimir el menú' }).click();
  await expect.poll(ancho).toBeLessThan(80);
  await accesible(page);
  // Con solo los iconos, el nombre sale al llegar con el teclado y el enlace sigue llamándose igual.
  const pagos = menu.getByRole('link', { name: 'Pagos' });
  await expect(pagos.locator('.menu-pista')).toHaveCSS('opacity', '0');
  await page.keyboard.press('Tab');
  await pagos.focus();
  await expect(pagos.locator('.menu-pista')).toHaveCSS('opacity', '1');
  await pagos.press('Enter');
  await expect(page.getByRole('heading', { name: 'Pagos', level: 1 })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Expandir el menú' })).toBeVisible();
  expect(await ancho()).toBeLessThan(80);

  const cuenta = page.getByRole('button', { name: /^Tu cuenta/ });
  await cuenta.click();
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Salir' })).toBeHidden();
  await expect(cuenta).toBeFocused();

  await page.setViewportSize({ width: 360, height: 760 });
  await expect(menu.getByRole('link', { name: 'Ayudas' })).toBeHidden();
  await menu.getByRole('button', { name: 'Más' }).click();
  expect(await defectos(page)).toEqual([]);
  await accesible(page);
  await menu.getByRole('link', { name: 'Ayudas' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ayudas');
  await expect(menu.getByRole('link', { name: 'Ayudas' })).toBeHidden();
});

test('el menú de Landu marca el apartado elegido aunque sea corto o esté al final', async ({ browser }) => {
  const { sesion } = await preparar();
  const mesa = await mesaDeLandu(browser, sesion);
  const menu = mesa.getByRole('navigation', { name: 'Landu' });
  for (const nombre of ['Mediaciones', 'Empresas', 'Retos']) {
    await menu.getByRole('link', { name: nombre }).click();
    await expect(mesa.getByRole('region', { name: nombre, exact: true })).toBeInViewport();
    await mesa.waitForTimeout(200);
    await expect(menu.locator('[aria-current]')).toContainText(nombre);
  }
  await mesa.getByRole('region', { name: 'Proyectos' }).evaluate((e) => {
    window.dispatchEvent(new WheelEvent('wheel'));
    e.scrollIntoView();
  });
  await expect(menu.locator('[aria-current]')).toContainText('Proyectos');
});
