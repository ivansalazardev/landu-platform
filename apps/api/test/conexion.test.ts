import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { CONDICIONES_VERSION, type ConexionZona, type InicioZona, type SolicitudConexion } from '@landu/contracts';
import type { Idea } from '@landu/core';
import { unzipSync } from 'fflate';
import { crearLector, vuelveBien } from '../src/conexion/clientes';
import { abrirZona } from './zona-prueba';

const SERVICIO = 'https://api.landu.example';
const IDEA = { titulo: 'Facturas a mano', descripcion: 'Copiamos a mano unas 30 facturas cada semana.' };

/** Hace de Claude: publica quién es, como el de verdad. */
async function abrirCliente() {
  const documentos = new Map<string, unknown>();
  const servidor = createServer((req, res) => {
    const d = documentos.get(req.url!);
    if (req.url === '/desvio') return void res.writeHead(302, { location: '/yo' }).end();
    res
      .writeHead(d ? 200 : 404, { 'content-type': 'application/json' })
      .end(typeof d === 'string' ? d : JSON.stringify(d));
  });
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo));
  const origen = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  documentos.set('/yo', {
    client_id: `${origen}/yo`,
    client_name: 'Claude de prueba',
    redirect_uris: ['https://claude.example/vuelta', 'http://localhost/callback'],
  });
  documentos.set('/otro', {
    client_id: `${origen}/yo`,
    client_name: 'Impostor',
    redirect_uris: ['https://malo.example'],
  });
  documentos.set('/grande', `"${'a'.repeat(70_000)}"`);
  return { origen, id: `${origen}/yo`, cerrar: () => new Promise((listo) => servidor.close(listo)) };
}

test('solo se fía de los programas que conoce y de sus direcciones', async () => {
  const c = await abrirCliente();
  try {
    const leer = crearLector([c.origen]);
    const suyo = (await leer(c.id))!;
    assert.equal(suyo.nombre, 'Claude de prueba');
    for (const id of [
      `${c.origen}/otro`,
      `${c.origen}/desvio`,
      `${c.origen}/grande`,
      `${c.origen}/nada`,
      `${c.id}#x`,
      c.id.replace('http://', 'http://yo:clave@'),
      'http://169.254.169.254/latest/meta-data',
      'file:///etc/passwd',
      'no es una dirección',
    ])
      assert.equal(await leer(id), null, id);
    assert.equal(await crearLector(['https://claude.ai'])(c.id), null);
    for (const [destino, vale] of [
      ['https://claude.example/vuelta', true],
      ['https://claude.example/vuelta/', false],
      ['https://claude.example.malo.example/vuelta', false],
      ['https://claude.example/vuelta?x=1', false],
      ['http://localhost:51234/callback', true],
      ['http://localhost:51234/otra', false],
      ['http://127.0.0.1:51234/callback', false],
      ['http://localhost@malo.example/callback', false],
    ] as const)
      assert.equal(vuelveBien(suyo, destino), vale, destino);
  } finally {
    await c.cerrar();
  }
});

test('conectar Claude o ChatGPT y proponer desde allí, contra PostgreSQL', async (t) => {
  if (!process.env.DATABASE_URL) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const c = await abrirCliente();
  const z = await abrirZona(process.env.DATABASE_URL, 'conexion', {
    SERVICIO_URL: SERVICIO,
    CONEXION_ORIGENES: `${c.origen},https://claude.example`,
  });
  try {
    const nora = await z.empresa('Conservas Ñora S.L.');
    const ana = await z.acceso(nora, 'Ana Real', 'ana@nora.example');
    await ana('POST', '/personas', { nombre: 'Luis Gil', correo: 'luis@nora.example', papel: 'equipo' });
    const luis = (await z.entrar('luis@nora.example'))!;
    const sinCorreo = await z.acceso(nora, 'Pía Sin Correo');
    assert.equal(((await luis('GET', '/inicio')).cuerpo as InicioZona).conexion, `${SERVICIO}/mcp`);
    assert.equal(((await sinCorreo('GET', '/inicio')).cuerpo as InicioZona).conexion, null);

    // Lo primero que hace Claude: llamar sin llave y seguir las indicaciones.
    const sin = await z.pide('POST', '/mcp', {}, {});
    assert.equal(sin.estado, 401);
    const guia = `${SERVICIO}/.well-known/oauth-protected-resource/mcp`;
    assert.match(String(sin.cabeceras['www-authenticate']), new RegExp(`resource_metadata="${guia}"`));
    const recurso = (await z.pide('GET', new URL(guia).pathname)).cuerpo;
    assert.deepEqual([recurso.resource, recurso.authorization_servers], [`${SERVICIO}/mcp`, [SERVICIO]]);
    const servidor = (await z.pide('GET', '/.well-known/oauth-authorization-server')).cuerpo;
    assert.equal(servidor.issuer, SERVICIO);
    assert.deepEqual(servidor.code_challenge_methods_supported, ['S256']);

    const verificador = randomBytes(32).toString('base64url');
    const pide = {
      response_type: 'code',
      client_id: c.id,
      redirect_uri: 'https://claude.example/vuelta',
      state: 'estado de ida&vuelta',
      code_challenge: createHash('sha256').update(verificador).digest('base64url'),
      code_challenge_method: 'S256',
      resource: `${SERVICIO}/mcp`,
      scope: 'ideas',
    };
    const autoriza = async (cambia: Record<string, string> = {}) => {
      const r = await z.pide('GET', `/oauth/autorizar?${new URLSearchParams({ ...pide, ...cambia })}`);
      assert.equal(r.estado, 302);
      return String(r.cabeceras.location);
    };
    // Si no se sabe a quién se devuelve, la persona se queda en Landu.
    for (const mal of [{ client_id: 'https://malo.example/yo' }, { redirect_uri: 'https://malo.example/vuelta' }])
      assert.equal(await autoriza(mal), 'https://web.test/conectar');
    for (const [mal, error] of [
      [{ code_challenge_method: 'plain' }, 'invalid_request'],
      [{ code_challenge: '' }, 'invalid_request'],
      [{ response_type: 'token' }, 'invalid_request'],
      [{ resource: 'https://otro.example/mcp' }, 'invalid_target'],
    ] as const) {
      const vuelta = new URL(await autoriza(mal));
      assert.deepEqual(
        [
          vuelta.origin,
          vuelta.searchParams.get('error'),
          vuelta.searchParams.get('state'),
          vuelta.searchParams.get('iss'),
        ],
        ['https://claude.example', error, pide.state, SERVICIO],
      );
    }

    // La persona ve quién lo pide y adónde vuelve, y decide.
    const nuevaSolicitud = async () => /^https:\/\/web\.test\/conectar#([\w-]{43})$/.exec(await autoriza())![1]!;
    const solicitud = await nuevaSolicitud();
    assert.equal((await z.pide('POST', '/zona/conectar', {}, { solicitud })).estado, 401);
    assert.equal((await sinCorreo('POST', '/conectar', { solicitud })).estado, 404);
    assert.deepEqual((await luis('POST', '/conectar', { solicitud })).cuerpo as SolicitudConexion, {
      nombre: 'Claude de prueba',
      vuelveA: 'claude.example',
      persona: 'Luis Gil',
      empresa: 'Conservas Ñora S.L.',
    });
    const decide = async (s: string, acepta: boolean, quien = luis) =>
      new URL((await quien('POST', '/conectar/decidir', { solicitud: s, acepta })).cuerpo.ir as string).searchParams;
    assert.equal((await decide(await nuevaSolicitud(), false)).get('error'), 'access_denied');
    const vuelta = await decide(solicitud, true);
    assert.deepEqual([vuelta.get('state'), vuelta.get('iss')], [pide.state, SERVICIO]);
    assert.equal((await luis('POST', '/conectar/decidir', { solicitud, acepta: true })).estado, 404, 'vale una vez');

    // Cambia el código por las llaves. Con algo que no cuadre, no.
    const FORM = { 'content-type': 'application/x-www-form-urlencoded' };
    const llaves = (campos: Record<string, string>) =>
      z.pide('POST', '/oauth/llaves', FORM, new URLSearchParams(campos).toString());
    const canje = (codigo: string) => ({
      grant_type: 'authorization_code',
      code: codigo,
      client_id: c.id,
      redirect_uri: pide.redirect_uri,
      code_verifier: verificador,
      resource: pide.resource,
    });
    const bueno = canje(vuelta.get('code')!);
    for (const [mal, error] of [
      [{ code_verifier: 'otro' }, 'invalid_grant'],
      [{ client_id: `${c.origen}/otro` }, 'invalid_grant'],
      [{ redirect_uri: 'http://localhost/callback' }, 'invalid_grant'],
      [{ code: 'inventado' }, 'invalid_grant'],
      [{ resource: 'https://otro.example/mcp' }, 'invalid_target'],
      [{ grant_type: 'password' }, 'unsupported_grant_type'],
    ] as const) {
      const r = await llaves({ ...bueno, ...mal });
      assert.deepEqual([r.estado, r.cuerpo], [400, { error }]);
    }
    const dadas = (await llaves(bueno)).cuerpo as { access_token: string; refresh_token: string; expires_in: number };
    assert.equal(dadas.expires_in, 3600);
    const guardado = JSON.stringify([
      (await z.db.pool.query('SELECT * FROM conexion_llaves')).rows,
      (await z.db.pool.query('SELECT * FROM conexion_codigos')).rows,
      (await z.db.pool.query('SELECT * FROM conexion_solicitudes')).rows,
    ]);
    for (const s of [dadas.access_token, dadas.refresh_token, bueno.code, solicitud])
      assert.equal(guardado.includes(s), false, 'los secretos no se guardan');

    // Desde Claude, con el protocolo de 2025 y con el nuevo.
    const JSONS = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    const llama = async (llave: string, method: string, params: object = {}, mas: Record<string, string> = {}) => {
      const r = await z.pide(
        'POST',
        '/mcp',
        { ...JSONS, authorization: `Bearer ${llave}`, ...mas },
        { jsonrpc: '2.0', id: 1, method, params },
      );
      const datos = typeof r.cuerpo === 'string' ? /data: (\{.*\})/.exec(r.cuerpo)?.[1] : null;
      return { estado: r.estado, ...(datos ? JSON.parse(datos) : r.cuerpo || {}) };
    };
    const inicio = await llama(dadas.access_token, 'initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'prueba', version: '1' },
    });
    assert.match(inicio.result.instructions, /^Landu recoge ideas/);
    assert.ok(inicio.result.instructions.split('\n')[0].length <= 512);
    // Con condiciones nuevas sin aceptar, la conexión tampoco vale.
    await z.db.pool.query("UPDATE condiciones_aceptadas SET version = '2020-01-01'");
    assert.equal((await llama(dadas.access_token, 'tools/list')).estado, 401);
    await z.db.pool.query('UPDATE condiciones_aceptadas SET version = $1', [CONDICIONES_VERSION]);
    const { tools } = (await llama(dadas.access_token, 'tools/list')).result;
    assert.deepEqual(
      tools.map((h: { name: string; annotations: { readOnlyHint: boolean } }) => [h.name, h.annotations.readOnlyHint]),
      [
        ['sugerir_reto', false],
        ['mis_retos_sugeridos', true],
      ],
    );
    await z.llegan();
    const propone = (args: object, llave = dadas.access_token) =>
      llama(llave, 'tools/call', { name: 'sugerir_reto', arguments: args });
    const hecha = await propone(IDEA);
    assert.match(hecha.result.content[0].text, /Pendiente de que la revise un responsable/);
    await propone(IDEA);
    const ideas = (await ana('GET', '/ideas')).cuerpo.ideas as Idea[];
    assert.deepEqual(
      ideas.map((i) => [i.titulo, i.autor.nombre, i.origen, i.estado]),
      [[IDEA.titulo, 'Luis Gil', 'conexion', 'recibida']],
      'repetir la herramienta no la duplica, y no se publica nada',
    );
    assert.deepEqual(await z.llegan(), ['ana@nora.example: Hay ideas nuevas de tu equipo']);
    assert.equal((await propone({ titulo: 'Sin más' })).result.isError, true);
    const nuevo = {
      _meta: {
        'io.modelcontextprotocol/protocolVersion': '2026-07-28',
        'io.modelcontextprotocol/clientInfo': { name: 'prueba', version: '1' },
        'io.modelcontextprotocol/clientCapabilities': {},
      },
    };
    const moderna = await llama(
      dadas.access_token,
      'tools/call',
      { name: 'mis_retos_sugeridos', arguments: {}, ...nuevo },
      { 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/call', 'mcp-name': 'mis_retos_sugeridos' },
    );
    assert.match(moderna.result.content[0].text, /Facturas a mano/);
    // Lo que un compañero escribe al decidir se queda en Landu.
    await z.db.pool.query(
      'UPDATE ideas SET estado = \'descartada\', pasos = \'[{"que":"descartada","nota":"Habla con Zoe"}]\' WHERE origen = \'conexion\'',
    );
    const conNota = await llama(dadas.access_token, 'tools/call', { name: 'mis_retos_sugeridos', arguments: {} });
    assert.match(conNota.result.content[0].text, /"hanDejadoUnaNota":true/);
    assert.doesNotMatch(conNota.result.content[0].text, /Zoe/);
    const skills = await llama(dadas.access_token, 'skills/list', nuevo, {
      'mcp-protocol-version': '2026-07-28',
      'mcp-method': 'skills/list',
    });
    assert.match(JSON.stringify(skills.result), /sugerir-retos-landu/);
    // Una suscripción no puede dejar la petición abierta para siempre.
    const escucha = await llama(
      dadas.access_token,
      'subscriptions/listen',
      { notifications: { toolsListChanged: true }, ...nuevo },
      { 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'subscriptions/listen' },
    );
    assert.ok(escucha.error, JSON.stringify(escucha));
    // Una página ajena abierta en el navegador no puede usarla; GET no abre nada.
    assert.equal((await llama(dadas.access_token, 'tools/list', {}, { origin: 'https://malo.example' })).estado, 403);
    assert.equal((await z.pide('GET', '/mcp', { authorization: `Bearer ${dadas.access_token}` })).estado, 405);
    // La llave de la conexión no abre la zona, ni la sesión de la zona abre el conector.
    assert.equal((await z.pide('GET', '/zona/ideas', { cookie: `landu_zona=${dadas.access_token}` })).estado, 401);
    assert.equal((await llama(dadas.refresh_token, 'tools/list')).estado, 401);

    // Renovar da otra pareja. Repetir enseguida sirve; más tarde, alguien la ha copiado y se corta todo.
    const renueva = (llave: string, id = c.id) =>
      llaves({ grant_type: 'refresh_token', refresh_token: llave, client_id: id });
    assert.equal((await renueva(dadas.refresh_token, `${c.origen}/otro`)).estado, 400);
    const otra = (await renueva(dadas.refresh_token)).cuerpo as typeof dadas;
    assert.equal((await renueva(dadas.refresh_token)).estado, 200);
    assert.ok((await llama(otra.access_token, 'tools/list')).result);
    await z.db.pool.query(
      "UPDATE conexion_llaves SET usada_at = usada_at - interval '1 minute' WHERE usada_at IS NOT NULL",
    );
    assert.equal((await renueva(dadas.refresh_token)).estado, 400);
    assert.equal((await llama(otra.access_token, 'tools/list')).estado, 401);
    assert.equal((await renueva(otra.refresh_token)).estado, 400);

    // Usar el código dos veces corta la conexión que salió de él.
    const conecta = async (quien = luis) => {
      const codigo = (await decide(await nuevaSolicitud(), true, quien)).get('code')!;
      return { codigo, ...((await llaves(canje(codigo))).cuerpo as typeof dadas) };
    };
    const robada = await conecta();
    assert.equal((await llaves(canje(robada.codigo))).estado, 400);
    assert.equal((await llama(robada.access_token, 'tools/list')).estado, 401);

    // Cada persona ve y quita las suyas. Al perder el acceso a Landu, también se corta.
    const suya = await conecta();
    const lista = (await luis('GET', '/conexiones')).cuerpo as ConexionZona[];
    assert.deepEqual(
      lista.map((x) => x.nombre),
      ['Claude de prueba'],
    );
    assert.deepEqual((await ana('GET', '/conexiones')).cuerpo, []);
    assert.equal((await ana('POST', `/conexiones/${lista[0]!.id}/quitar`)).estado, 404);
    assert.deepEqual((await luis('POST', `/conexiones/${lista[0]!.id}/quitar`)).cuerpo, []);
    assert.equal((await llama(suya.access_token, 'tools/list')).estado, 401);
    const ultima = await conecta();
    const { personas } = (await ana('GET', '/personas')).cuerpo as { personas: { id: string; correo: string }[] };
    await ana('PUT', `/personas/${personas.find((p) => p.correo === 'luis@nora.example')!.id}`, { papel: null });
    assert.equal((await llama(ultima.access_token, 'tools/list')).estado, 401);
    assert.equal((await renueva(ultima.refresh_token)).estado, 400);

    // Lo que caduca deja de valer.
    const de = await conecta(ana);
    await z.db.pool.query("UPDATE conexion_llaves SET caduca_at = now() - interval '1 second'");
    assert.equal((await llama(de.access_token, 'tools/list')).estado, 401);
    assert.equal((await renueva(de.refresh_token)).estado, 400);

    // La skill para toda la empresa se puede abrir.
    const zip = await z.pide('GET', '/skill/landu.zip');
    const [fichero] = Object.entries(unzipSync(new Uint8Array(zip.crudo)));
    assert.equal(fichero![0], 'sugerir-retos-landu/SKILL.md');
    assert.match(Buffer.from(fichero![1]).toString(), /^---\nname: sugerir-retos-landu\ndescription: /);
  } finally {
    await z.cerrar();
    await c.cerrar();
  }
});

test('sin dirección pública, la conexión no existe', async (t) => {
  if (!process.env.DATABASE_URL) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const z = await abrirZona(process.env.DATABASE_URL, 'sinconexion');
  try {
    for (const [metodo, ruta] of [
      ['GET', '/.well-known/oauth-authorization-server'],
      ['GET', '/.well-known/oauth-protected-resource'],
      ['GET', '/oauth/autorizar'],
      ['POST', '/oauth/llaves'],
      ['POST', '/mcp'],
    ] as const)
      assert.equal((await z.pide(metodo, ruta)).estado, 404, ruta);
  } finally {
    await z.cerrar();
  }
});
