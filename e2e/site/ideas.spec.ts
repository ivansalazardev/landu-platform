import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { expect, test, type Page } from '@playwright/test';
import { EICAR } from '../../apps/api/test/antivirus-prueba';
import { accesible, ANCHOS, defectos, entrarEnZona, landu, mesaDeLandu, saltarBienvenida, vigilar } from './comun';

/** El enlace que ha llegado al buzón de esa persona. */
async function enlaceDe(correo: string): Promise<string> {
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
async function entrar(page: Page, correo: string): Promise<void> {
  await page.goto(`/entrar#${await enlaceDe(correo)}`);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
const repasa = async (page: Page) => {
  for (const width of ANCHOS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await defectos(page), `${page.url()} a ${width}`).toEqual([]);
    await accesible(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
};

test('un empleado propone, también desde Claude, y un responsable decide', async ({ browser }) => {
  test.setTimeout(180_000);
  const { pide, sesion } = await landu();
  const dominio = `cajas${Date.now()}.example`;
  const nombre = `Cajas ${dominio}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const empresa = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  await pide(`/empresas/${empresa}/accesos`, { persona: 'Ana Prueba', correo: `ana@${dominio}` });

  // La responsable abre la puerta a los correos de su empresa.
  const nueva = async () => (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  const ana = await nueva();
  await entrar(ana, `ana@${dominio}`);
  await saltarBienvenida(ana);
  const errores = vigilar(ana);
  await expect(ana.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
  await ana.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Ideas' }).click();
  await ana.getByRole('link', { name: 'Invitar a tu equipo' }).click();
  await ana.getByRole('button', { name: `Activar para @${dominio}` }).click();
  await expect(ana.getByText(/Pásales la dirección/)).toBeVisible();
  await repasa(ana);

  // Un empleado pulsa «Conectar» en Claude sin haber entrado nunca: su correo le basta y vuelve donde estaba.
  const claude = createServer((_, res) =>
    res.setHeader('content-type', 'application/json').end(
      JSON.stringify({
        client_id: 'http://127.0.0.1:3206/yo',
        client_name: 'Claude de prueba',
        redirect_uris: ['http://127.0.0.1:3206/vuelta'],
      }),
    ),
  );
  await new Promise<void>((listo) => claude.listen(3206, '127.0.0.1', listo));
  try {
    const verificador = randomBytes(32).toString('base64url');
    const pideConectar = `http://127.0.0.1:3201/oauth/autorizar?${new URLSearchParams({
      response_type: 'code',
      client_id: 'http://127.0.0.1:3206/yo',
      redirect_uri: 'http://127.0.0.1:3206/vuelta',
      state: 'x',
      code_challenge: createHash('sha256').update(verificador).digest('base64url'),
      code_challenge_method: 'S256',
    })}`;
    const luis = await nueva();
    await luis.goto(pideConectar);
    await luis.getByLabel('Tu correo de trabajo').fill(`luis.gil@${dominio}`);
    await luis.getByRole('button', { name: 'Enviarme el enlace' }).click();
    await expect(luis.getByRole('status')).toContainText('recibirás el enlace');
    await entrar(luis, `luis.gil@${dominio}`);
    await expect(luis.getByRole('heading', { name: '¿Conectar Claude de prueba con Landu?' })).toBeVisible();
    await expect(luis.getByText('Luis Gil')).toBeVisible();
    await repasa(luis);
    await luis.getByRole('button', { name: 'Conectar', exact: true }).click();
    await luis.waitForURL(/127\.0\.0\.1:3206\/vuelta\?/);
    const codigo = new URL(luis.url()).searchParams.get('code')!;
    const llaves = (await (
      await fetch('http://127.0.0.1:3201/oauth/llaves', {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: codigo,
          client_id: 'http://127.0.0.1:3206/yo',
          redirect_uri: 'http://127.0.0.1:3206/vuelta',
          code_verifier: verificador,
        }),
      })
    ).json()) as { access_token: string };
    const r = await fetch('http://127.0.0.1:3201/mcp', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${llaves.access_token}`,
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'sugerir_reto',
          arguments: { titulo: 'Avisos que se olvidan', descripcion: 'Se nos pasan los avisos de mantenimiento.' },
        },
      }),
    });
    expect(await r.text()).toContain('Pendiente de que la revise un responsable');

    // En su zona solo ve sus ideas. Con una frase, el asistente le escribe otra.
    await luis.goto('/zona');
    await expect(luis.getByRole('heading', { name: /¿Qué mejorarías en tu trabajo\?/ })).toBeVisible();
    await repasa(luis);
    await saltarBienvenida(luis);
    await expect(luis.getByRole('heading', { name: 'Tus ideas' })).toBeVisible();
    await expect(luis.getByRole('navigation', { name: 'Tu zona' }).getByRole('link')).toHaveText(['Tus ideas']);
    await expect(luis.getByText(/^Luis Gil, .*desde Claude o ChatGPT/)).toBeVisible();
    await repasa(luis);
    await luis.getByLabel('¿Qué os está costando tiempo o dinero?').fill('contamos las cajas a mano');
    await luis.getByRole('button', { name: 'Escribir el reto por mí' }).click();
    const panel = luis.getByRole('complementary', { name: 'Asistente de Landu' });
    await expect(panel.getByLabel('El problema, en una línea')).toHaveValue('Las cajas se cuentan a mano');
    await expect(panel.getByRole('button', { name: 'Elegir cómo se resuelve' })).toHaveCount(0);
    await panel.getByRole('button', { name: 'Proponer a mi empresa' }).click();
    await expect(panel.getByText(/Un responsable de tu empresa la revisa/)).toBeVisible();
    await expect(luis.getByRole('region', { name: 'Pendientes de revisar' }).getByRole('listitem')).toHaveCount(2);
    await luis.getByLabel(/^Tu nombre/).fill('Luis Gil Mora');
    await luis.getByRole('button', { name: 'Guardar mi nombre' }).click();
    await expect(luis.getByRole('button', { name: /^Tu cuenta/ })).toContainText('Luis Gil Mora');
    await luis.goto('/zona/pagos');
    await expect(luis.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
    await luis.goto('/zona/ideas/conectar');
    await expect(luis.getByRole('button', { name: 'Quitar Claude de prueba' })).toBeVisible();
    await repasa(luis);

    // Desarrolla la suya: contesta una pregunta y enseña el problema.
    await luis.goto('/zona');
    await luis.getByRole('link', { name: 'Avisos que se olvidan' }).click();
    const preguntas = luis.getByRole('region', { name: 'Para desarrollarla' });
    const pregunta = await preguntas.locator('label').innerText();
    await preguntas.getByRole('textbox').fill('Unas tres veces al mes.');
    await preguntas.getByRole('button', { name: 'Guardar la respuesta' }).click();
    await expect(luis.getByLabel(/^Lo que conviene saber/)).toHaveValue(/Unas tres veces al mes\./);
    await expect(preguntas.locator('label')).not.toHaveText(pregunta);
    const adjuntos = luis.getByRole('region', { name: 'Archivos' });
    const foto = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    );
    const elegir = adjuntos.locator('input[type=file]');
    await elegir.setInputFiles({ name: 'programa.exe', mimeType: 'application/octet-stream', buffer: foto });
    await expect(adjuntos.getByRole('alert')).toContainText('no se puede adjuntar');
    // El del virus no se queda, y los que vienen después en la misma tanda se pueden volver a elegir.
    await elegir.setInputFiles({ name: 'avisos.csv', mimeType: 'text/csv', buffer: Buffer.from(EICAR) });
    await expect(adjuntos.getByRole('alert')).toContainText('avisos.csv: No lo hemos guardado');
    await elegir.setInputFiles([
      { name: 'pizarra.png', mimeType: 'image/png', buffer: foto },
      { name: 'avisos de marzo.csv', mimeType: 'text/csv', buffer: Buffer.from('fecha;aviso') },
    ]);
    await expect(adjuntos.getByRole('listitem')).toHaveCount(2);
    await expect
      .poll(() =>
        adjuntos
          .getByRole('listitem')
          .locator('img')
          .evaluate((i: HTMLImageElement) => i.naturalWidth),
      )
      .toBe(1);
    await repasa(luis);

    // La responsable le pregunta lo que falta, la acepta y la resuelven ellos: queda registrado.
    await ana.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Inicio' }).click();
    await ana.getByRole('link', { name: /2 ideas de tu equipo esperan una decisión/ }).click();
    await repasa(ana);
    await ana.getByRole('link', { name: 'Avisos que se olvidan' }).click();
    await ana.getByRole('button', { name: /^Preguntárselo a Luis Gil/ }).click();
    const charla = ana.getByRole('region', { name: 'Conversación' });
    await expect(charla.getByRole('listitem')).toHaveCount(1);
    await luis.reload();
    await luis.getByLabel('Escribe a los responsables de tu empresa').fill('Los lleva Mantenimiento.');
    await luis.getByRole('button', { name: 'Enviar', exact: true }).click();
    await expect(luis.getByRole('region', { name: 'Conversación' }).getByRole('listitem')).toHaveCount(2);
    await ana.reload();
    await expect(charla).toContainText('Los lleva Mantenimiento.');
    await repasa(ana);
    await ana.getByRole('button', { name: 'Aceptar la idea' }).click();
    await expect(ana.getByRole('heading', { name: '¿Cómo lo vais a resolver?' })).toBeVisible();
    await ana.getByRole('button', { name: /^Con nuestro equipo/ }).click();
    await ana.getByLabel(/Quién se encarga/).fill('Lo lleva Informática');
    await ana.getByRole('button', { name: 'Lo resolvemos nosotros' }).click();
    await expect(ana.getByRole('region', { name: 'Qué ha pasado' })).toContainText('Lo lleva Informática');
    await ana.getByRole('link', { name: 'Todas las ideas' }).click();
    const nuestras = ana.getByRole('region', { name: 'Las resolvéis vosotros' });
    await expect(nuestras.getByText('Lo lleva Informática')).toBeVisible();
    await nuestras.getByRole('button', { name: 'Ya está resuelta' }).click();
    await nuestras.getByLabel(/Cómo quedó/).fill('Calendario compartido');
    await nuestras.getByRole('button', { name: 'Guardar' }).click();
    await expect(ana.getByRole('region', { name: 'Terminadas' }).getByText('Calendario compartido')).toBeVisible();

    await ana.getByRole('link', { name: 'Revisar', exact: true }).click();
    await ana.getByRole('button', { name: 'Mejorar con el asistente' }).click();
    const suyo = ana.getByRole('complementary', { name: 'Asistente de Landu' });
    await suyo.getByLabel(/^Lo que conviene saber/).fill(`En ${nombre} usamos Excel.`);
    await suyo.getByRole('button', { name: 'Guardar los cambios' }).click();
    await expect(suyo.getByText('Cambios guardados.')).toBeVisible();
    await suyo.getByRole('button', { name: 'Cerrar el asistente' }).click();
    await expect(ana.getByText(/Lleva .*el nombre de la empresa/)).toBeVisible();
    await repasa(ana);
    await ana.getByLabel(/^Lo que conviene saber/).fill('Usamos Excel.');
    await expect(ana.getByRole('button', { name: 'Aceptar la idea' })).toBeDisabled();
    await ana.getByRole('button', { name: 'Guardar los cambios' }).click();
    await ana.locator('input[type=file]').setInputFiles({
      name: `${nombre}.csv`,
      mimeType: 'text/csv',
      buffer: Buffer.from('fecha;cajas'),
    });
    await expect(ana.getByRole('region', { name: 'Archivos' }).getByRole('listitem')).toHaveCount(1);
    await ana.getByRole('button', { name: 'Aceptar la idea' }).click();

    // La otra, con alguien de fuera: de su zona, sénior y con un certificado.
    await ana.getByRole('button', { name: /^Con alguien de fuera/ }).click();
    const busca = ana.getByRole('form', { name: 'A quién buscáis' });
    await busca.getByRole('radio', { name: 'De unas provincias' }).check();
    await busca.getByLabel(/^Provincias desde/).selectOption('Bizkaia');
    await busca.getByLabel(/^Provincias desde/).selectOption('Gipuzkoa');
    await busca.getByRole('button', { name: /Gipuzkoa/ }).click();
    await busca.getByRole('radio', { name: 'Sénior, 8 años o más' }).check();
    await busca.getByLabel(/^Qué tiene que cumplir/).fill('Certificado ISO 27001.');
    await repasa(ana);
    await busca.getByRole('button', { name: 'Enviar a Landu' }).click();
    await expect(ana.getByText('Buscando fuera, Landu prepara la ficha')).toBeVisible();
    await expect(ana.getByRole('region', { name: 'Qué ha pasado' }).getByRole('listitem')).toHaveCount(4);
    await luis.goto('/zona');
    await expect(luis.getByText('Buscando fuera, Landu prepara la ficha')).toBeVisible();

    // Landu recibe lo pedido ya puesto, abre el archivo y lo comparte con otro nombre.
    const mesa = await mesaDeLandu(browser, sesion);
    await mesa.getByRole('button', { name: `Preparar la ficha de ${nombre}` }).click();
    const ficha = mesa.getByRole('form', { name: 'Ficha del reto' });
    await expect(ficha.getByLabel(/^Qué tiene que cumplir/)).toHaveValue('Certificado ISO 27001.');
    await expect(ficha.getByRole('radio', { name: 'Sénior, 8 años o más' })).toBeChecked();
    await expect(ficha.getByRole('button', { name: /Bizkaia/ })).toBeVisible();
    const descarga = mesa.waitForEvent('download');
    await ficha.getByRole('button', { name: `${nombre}.csv` }).click();
    expect((await descarga).suggestedFilename()).toContain('.csv');
    await ficha.getByLabel(/^Con qué nombre/).fill('Cajas de un mes');
    await ficha.getByRole('button', { name: 'Compartir', exact: true }).click();
    await expect(ficha.getByText(/Lo ven como «Cajas de un mes/)).toBeVisible();
    await repasa(mesa);
    await ficha.getByRole('button', { name: /Enviar al cliente/ }).click();
    await expect(ficha).toBeHidden();
    await ana.goto('/zona');
    await ana.getByRole('link', { name: /Revisar la ficha de tu reto/ }).click();
    await repasa(ana);
    // Lo que se cambia sin guardar no se publica sin querer.
    const publicar = ana.getByRole('button', { name: /Publicar sin el nombre/ });
    await ana.getByText('A quién le llega', { exact: true }).click();
    await ana.getByRole('radio', { name: 'Solo los que se elijan' }).check();
    await expect(publicar).toBeDisabled();
    await ana.getByRole('radio', { name: 'Todos los que cumplan esto' }).check();
    await publicar.click();
    await expect(ana.getByText(/Todavía no hay propuestas/)).toBeVisible();

    // Solo le llega a quien encaja, y ninguno ve la provincia.
    const provincia = { fuera: 'Sevilla', dentro: 'Bizkaia' };
    for (const [cual, donde] of Object.entries(provincia)) {
      const equipo = `Equipo de ${donde} ${dominio}`;
      const alta = await pide('/empresas', { nombre: equipo, parte: 'proveedor' });
      const id = alta.empresas.find((e: { nombre: string }) => e.nombre === equipo).id as string;
      const p = await entrarEnZona(browser, pide, id, 'Marta Prueba');
      await p.getByRole('link', { name: 'Retos', exact: true }).click();
      await expect(p.getByRole('link', { name: /Las cajas se cuentan a mano/ })).toHaveCount(0);
      await p.getByRole('link', { name: 'Completa tu perfil' }).click();
      await p.getByRole('button', { name: 'Guardar mi perfil' }).click();
      await expect(p.getByText('Escribe cuántos años.')).toBeVisible();
      await repasa(p);
      await p.getByLabel('Dónde estás').selectOption(donde);
      await p.getByLabel('Años de experiencia').fill('12');
      await p.getByRole('button', { name: 'Guardar mi perfil' }).click();
      await expect(p.getByText('12 años', { exact: true })).toBeVisible();
      await repasa(p);
      await p.getByRole('link', { name: 'Retos', exact: true }).click();
      await expect(p.getByRole('link', { name: 'Cambiar qué me llega' })).toBeVisible();
      const reto = p.getByRole('link', { name: /Las cajas se cuentan a mano/ });
      if (cual === 'fuera') {
        await expect(reto).toHaveCount(0);
        continue;
      }
      await reto.click();
      const suya = p.getByRole('region', { name: 'La ficha' });
      await expect(suya).toContainText('Certificado ISO 27001.');
      await expect(suya.getByRole('link', { name: /Cajas de un mes/ })).toBeVisible();
      expect(await suya.innerText()).not.toMatch(/Bizkaia|Cajas cajas/);
      await repasa(p);
    }
    // Lo escrito a mano aparece en la lista sin volver a cargar la página.
    await ana.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Ideas' }).click();
    await ana.getByRole('link', { name: 'Escribirla a mano' }).click();
    await ana.getByLabel('El problema, en una línea').fill('Turnos en papel');
    await ana.getByLabel(/^Qué pasa/).fill('Los turnos se apuntan en papel y se pierden.');
    await ana.getByRole('button', { name: 'Guardar para madurarla' }).click();
    await expect(ana.getByRole('region', { name: 'Archivos' })).toBeVisible();
    await ana.getByRole('link', { name: 'Todas las ideas' }).click();
    await expect(ana.getByRole('region', { name: 'Madurando' }).getByText('Turnos en papel')).toBeVisible();
    expect(errores).toEqual([]);
  } finally {
    await new Promise((listo) => claude.close(listo));
  }
});

test('buscar a una persona: prueba, repreguntas y elección', async ({ browser }) => {
  test.setTimeout(120_000);
  const { pide, sesion } = await landu();
  const nombre = `Hornos ${Date.now()}`;
  const alta = async (empresa: string, parte: string) =>
    (await pide('/empresas', { nombre: empresa, parte })).empresas.find((e: { nombre: string }) => e.nombre === empresa)
      .id as string;
  const ana = await entrarEnZona(browser, pide, await alta(nombre, 'cliente'), 'Ana Prueba');
  const marta = await entrarEnZona(browser, pide, await alta(`Marta ${nombre}`, 'proveedor'), 'Marta Prueba');
  const errores = [...vigilar(ana), ...vigilar(marta)];
  const titulo = `Previsión de hornadas ${Date.now()}`;

  await ana.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Ideas' }).click();
  await ana.getByRole('link', { name: 'Escribirla a mano' }).click();
  await ana.getByLabel('El problema, en una línea').fill(titulo);
  await ana.getByLabel(/^Qué pasa/).fill('Horneamos a ojo y cada día tiramos pan que no se vende.');
  await ana.getByRole('button', { name: 'Guardar y elegir cómo se resuelve' }).click();
  await ana.getByRole('button', { name: /^Con una persona concreta/ }).click();
  const busca = ana.getByRole('form', { name: 'A quién buscáis' });
  await expect(busca.getByRole('group', { name: 'Empresa o freelance' })).toHaveCount(0);
  await busca.getByLabel(/^Qué tiene que saber hacer/).fill('Python, previsión de demanda');
  await busca.getByLabel(/^Cuánto tiempo hace falta/).fill('Un día a la semana');
  await busca.getByLabel(/^Un caso concreto/).fill('Tenemos las ventas de dos años por tienda y día.');
  await busca.getByLabel(/^Preguntas, una por línea/).fill('¿Qué mirarías primero?\n¿Cómo sabrías que funciona?');
  await repasa(ana);
  await busca.getByRole('button', { name: 'Enviar a Landu' }).click();
  await expect(ana.getByText('Buscando fuera, Landu prepara la ficha')).toBeVisible();

  const mesa = await mesaDeLandu(browser, sesion);
  await mesa.getByRole('button', { name: `Preparar la ficha de ${nombre}` }).click();
  const ficha = mesa.getByRole('form', { name: 'Ficha del reto' });
  await expect(ficha.getByLabel(/^Qué tiene que saber hacer/)).toHaveValue('Python, previsión de demanda');
  await repasa(mesa);
  await ficha.getByRole('button', { name: /Enviar al cliente/ }).click();
  await expect(ficha).toBeHidden();
  // Corregir después la ficha no quita la prueba.
  const suyo = mesa
    .locator('details')
    .filter({ has: mesa.getByText(titulo, { exact: true }) })
    .first();
  await suyo.locator('summary').first().click();
  await suyo.getByText('Cambiar la ficha antes de que se publique').click();
  await expect(suyo.getByLabel(/^Qué tiene que saber hacer/)).toHaveValue('Python, previsión de demanda');
  await suyo.getByLabel(/^Sector/).fill('Alimentación');
  await suyo.getByRole('button', { name: 'Guardar la ficha' }).click();
  await expect(suyo.getByRole('button', { name: 'Guardar la ficha' })).toBeHidden();
  await ana.goto('/zona');
  await ana.getByRole('link', { name: /Revisar la ficha de tu reto/ }).click();
  await expect(ana.getByRole('region', { name: 'La ficha' })).toContainText('Alimentación');
  await expect(ana.getByRole('heading', { name: 'La prueba' })).toBeVisible();
  await ana.getByRole('button', { name: /Publicar sin el nombre/ }).click();
  await expect(ana.getByText(/Todavía no hay propuestas/)).toBeVisible();

  // Se presenta con su perfil y la prueba. Recargar no borra lo contestado.
  await marta.getByRole('link', { name: 'Mi empresa' }).click();
  await marta.getByLabel('Quién eres').selectOption('freelance');
  await marta.getByLabel('Dónde estás').selectOption('Sevilla');
  await marta.getByLabel('Años de experiencia').fill('9');
  await marta.getByLabel(/¿Algo más\?/).fill('Python, SQL');
  await marta.getByRole('button', { name: 'Añadir un caso' }).click();
  await marta.getByLabel(/^Qué pasaba/).fill('Una tienda tiraba pan que no se vendía');
  await marta.getByLabel(/^Qué hiciste/).fill('Una previsión por día. Tiraban un tercio menos.');
  await repasa(marta);
  await marta.getByRole('button', { name: 'Guardar mi perfil' }).click();
  await expect(marta.getByText('Una tienda tiraba pan que no se vendía')).toBeVisible();
  // Quien trabaja por su cuenta no tiene una empresa aparte.
  await expect(marta.getByRole('link', { name: 'Mi perfil' })).toBeVisible();
  await repasa(marta);
  // Cuántos hay depende de las pruebas que corran a la vez; el suyo se abre por su título.
  await marta.getByRole('link', { name: /[1-9]\d* retos? abiertos? para ti/ }).click();
  await marta.getByRole('link', { name: new RegExp(titulo) }).click();
  await marta.getByRole('button', { name: 'Hacer la prueba y presentarme' }).click();
  const prueba = marta.getByRole('form', { name: 'La prueba' });
  await prueba.getByLabel('¿Qué mirarías primero?').fill('Las ventas de los lunes.');
  await marta.reload();
  await marta.getByRole('button', { name: 'Hacer la prueba y presentarme' }).click();
  await expect(prueba.getByLabel('¿Qué mirarías primero?')).toHaveValue('Las ventas de los lunes.');
  await prueba.getByLabel('¿Cómo sabrías que funciona?').fill('Comparando lo tirado con el mes anterior.');
  await repasa(marta);
  await prueba.getByRole('button', { name: 'Seguir' }).click();
  await prueba.getByLabel('¿Y si un lunes es festivo?').fill('  ');
  await prueba.getByRole('button', { name: 'Seguir' }).click();
  await expect(prueba.getByText('Falta contestar alguna pregunta.')).toBeVisible();
  await prueba.getByLabel('¿Y si un lunes es festivo?').fill('Se trata como un domingo.');
  await repasa(marta);
  await prueba.getByRole('button', { name: 'Seguir' }).click();
  const propuesta = marta.getByRole('form', { name: 'Tu propuesta' });
  await propuesta.getByLabel(/^Qué harías/).fill('Una previsión diaria por tienda.');
  await propuesta.getByLabel('Nombre').fill('Prueba en dos tiendas');
  await propuesta.getByLabel(/^Importe/).fill('3000');
  await propuesta.getByLabel('Fecha').fill('2099-02-01');
  await propuesta.getByLabel(/^Se da por buena/).fill('Se tira menos pan');
  await propuesta.getByRole('button', { name: 'Enviar a Landu' }).click();
  await expect(marta.getByText('Se trata como un domingo.')).toBeVisible();

  await mesa.reload();
  const enMesa = mesa.getByRole('article', { name: `Marta ${nombre}` });
  await expect(enMesa.getByText('Se trata como un domingo.')).toBeVisible();
  await enMesa.getByRole('button', { name: 'Presentar al cliente' }).click();
  await expect(enMesa.getByRole('button', { name: 'Presentar al cliente' })).toHaveCount(0);
  await ana.reload();
  const suya = ana.getByRole('article', { name: 'Proveedor A' });
  await expect(suya).toContainText('1 de 2: Python');
  await expect(suya).toContainText('Una tienda tiraba pan que no se vendía');
  await ana.getByText(/su prueba, su propuesta y preguntas/).click();
  await expect(ana.getByText('Se trata como un domingo.')).toBeVisible();
  expect(await ana.locator('main').innerText()).not.toMatch(/Marta/);
  await repasa(ana);
  await suya.getByRole('button', { name: /^Elegir/ }).click();
  await suya.getByRole('button', { name: 'Sí, elegir' }).click();
  await expect(ana.getByText(/Un día a la semana/)).toBeVisible();
  expect(errores).toEqual([]);
});

test('la pantalla de conectar no hace nada sin una petición válida', async ({ page }) => {
  await page.goto('/conectar');
  await expect(page.getByText(/Esta petición no vale o ha caducado/)).toBeVisible();
  await repasa(page);
});
