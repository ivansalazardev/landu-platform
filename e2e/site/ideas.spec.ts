import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { expect, test, type Page } from '@playwright/test';
import { accesible, ANCHOS, defectos, landu, vigilar } from './comun';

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
  test.setTimeout(90_000);
  const { pide } = await landu();
  const dominio = `cajas${Date.now()}.example`;
  const nombre = `Cajas ${dominio}`;
  const { empresas } = await pide('/empresas', { nombre, parte: 'cliente' });
  const empresa = empresas.find((e: { nombre: string }) => e.nombre === nombre).id as string;
  await pide(`/empresas/${empresa}/accesos`, { persona: 'Ana Prueba', correo: `ana@${dominio}` });

  // La responsable abre la puerta a los correos de su empresa.
  const nueva = async () => (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  const ana = await nueva();
  const errores = vigilar(ana);
  await entrar(ana, `ana@${dominio}`);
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
    await expect(luis.getByRole('heading', { name: 'Tus ideas' })).toBeVisible();
    await expect(luis.getByRole('navigation', { name: 'Tu zona' }).getByRole('link')).toHaveText(['Tus ideas']);
    await expect(luis.getByText(/^Luis Gil, .*desde Claude o ChatGPT/)).toBeVisible();
    await repasa(luis);
    await luis.getByLabel('¿Qué os está costando tiempo o dinero?').fill('contamos las cajas a mano');
    await luis.getByRole('button', { name: 'Escribir el reto por mí' }).click();
    const panel = luis.getByRole('complementary', { name: 'Asistente de Landu' });
    await expect(panel.getByLabel('El problema, en una línea')).toHaveValue('Las cajas se cuentan a mano');
    await expect(panel.getByRole('button', { name: 'Enviar a Landu' })).toHaveCount(0);
    await panel.getByRole('button', { name: 'Proponer a mi empresa' }).click();
    await expect(panel.getByText(/Un responsable de tu empresa la revisa/)).toBeVisible();
    await expect(luis.getByRole('region', { name: 'Pendientes de revisar' }).getByRole('listitem')).toHaveCount(2);
    await luis.getByLabel(/^Tu nombre/).fill('Luis Gil Mora');
    await luis.getByRole('button', { name: 'Guardar mi nombre' }).click();
    await expect(luis.getByRole('banner').getByText('Luis Gil Mora')).toBeVisible();
    await luis.goto('/zona/pagos');
    await expect(luis.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
    await luis.goto('/zona/ideas/conectar');
    await expect(luis.getByRole('button', { name: 'Quitar Claude de prueba' })).toBeVisible();
    await repasa(luis);

    // La responsable: una la resuelven ellos y queda registrado; la otra la mejora y la aprueba.
    await ana.getByRole('navigation', { name: 'Tu zona' }).getByRole('link', { name: 'Inicio' }).click();
    await ana.getByRole('link', { name: /2 ideas de tu equipo esperan una decisión/ }).click();
    await repasa(ana);
    const avisos = ana.getByRole('listitem').filter({ hasText: 'Avisos que se olvidan' });
    await avisos.getByRole('button', { name: 'Lo resolvemos nosotros' }).click();
    await avisos.getByLabel(/Quién se encarga/).fill('Lo lleva Informática');
    await avisos.getByRole('button', { name: 'Guardar' }).click();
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
    await expect(ana.getByRole('button', { name: 'Aprobar y enviar a Landu' })).toBeDisabled();
    await ana.getByRole('button', { name: 'Guardar los cambios' }).click();
    await ana.getByRole('button', { name: 'Aprobar y enviar a Landu' }).click();
    await expect(ana.getByText('Aprobada, Landu prepara la ficha')).toBeVisible();
    await expect(ana.getByRole('region', { name: 'Qué ha pasado' }).getByRole('listitem')).toHaveCount(3);
    await luis.goto('/zona');
    await expect(luis.getByText('Aprobada, Landu prepara la ficha')).toBeVisible();
    // Lo escrito a mano aparece en la lista sin volver a cargar la página.
    await ana.getByRole('link', { name: 'Todas las ideas' }).click();
    await ana.getByRole('link', { name: 'Escribirla a mano' }).click();
    await ana.getByLabel('El problema, en una línea').fill('Turnos en papel');
    await ana.getByLabel(/^Qué pasa/).fill('Los turnos se apuntan en papel y se pierden.');
    await ana.getByRole('button', { name: 'Guardar en Ideas' }).click();
    await expect(ana.getByRole('region', { name: 'Por decidir' }).getByText('Turnos en papel')).toBeVisible();
    expect(errores).toEqual([]);
  } finally {
    await new Promise((listo) => claude.close(listo));
  }
});

test('la pantalla de conectar no hace nada sin una petición válida', async ({ page }) => {
  await page.goto('/conectar');
  await expect(page.getByText(/Esta petición no vale o ha caducado/)).toBeVisible();
  await repasa(page);
});
