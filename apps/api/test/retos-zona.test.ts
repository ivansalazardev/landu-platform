import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CONDICIONES_VERSION,
  type InicioZona,
  type PlataformaPanel,
  type ProyectoZona,
  type RetoAbierto,
} from '@landu/contracts';
import { createDbConnection } from '@landu/db';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import type { Aviso } from '../src/retos/correo';
import { AvisosService } from '../src/zona/avisos.service';

const CLAVE = 'clave-de-prueba-larga';
const FICHA = {
  titulo: 'Lectura de pedidos',
  descripcion: 'Se copian a mano 40 pedidos al día desde correos.',
  alcance: 'Los pedidos llegan en PDF.',
  sector: 'Alimentación',
  zona: 'País Vasco',
  presupuesto: 'Entre 15.000 y 40.000 €',
};
const PROPUESTA = {
  solucion: 'Un lector que aprende de cada pedido.',
  parecido: 'Lo hicimos en una distribuidora.',
  condiciones: 'Soporte de lunes a viernes.',
  cuotaMesCent: 9_900,
  entregas: [{ titulo: 'Prueba real', importeCent: 600_000, vence: '2099-02-01', criterios: ['Lee el 90 %'] }],
};

test('del reto anónimo al acuerdo, contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `retoszona_${Date.now()}`;
  const admin = createDbConnection(url);
  await admin.pool.query(`CREATE SCHEMA ${esquema}`);
  const conEsquema = new URL(url);
  conEsquema.searchParams.set('options', `-c search_path=${esquema}`);
  const config = RetosConfigSchema.parse({
    NODE_ENV: 'test',
    DATABASE_URL: conEsquema.toString(),
    CORS_ORIGIN: 'https://web.test, https://otra.test',
    IP_HEADER: 'x-ip-prueba',
    PANEL_CLAVE: CLAVE,
  });
  assert.equal(config.WEB_URL, 'https://web.test');
  const db = createDbConnection(config.DATABASE_URL);
  for (const m of fs.readdirSync(path.resolve('../../supabase/migrations')).filter((f) => f > '0003')) {
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}`), 'utf8'));
  }
  const buzon: Aviso[] = [];
  let averiado = '';
  const app = await crearRetosApp(config, async (a) => {
    if (a.para === averiado) throw new Error('buzón lleno');
    buzon.push(a);
  });
  const avisos = app.get(AvisosService);
  /** Lo que ha llegado desde la última vez, como `destinatario: asunto`. */
  const llegan = async () => {
    await avisos.terminar();
    return buzon
      .splice(0)
      .map((a) => `${a.para ?? 'landu'}: ${a.asunto}`)
      .sort();
  };

  type Metodo = 'GET' | 'POST' | 'PUT';
  const pide = async (method: Metodo, ruta: string, headers: Record<string, string> = {}, payload?: object) => {
    const r = await app.inject({ method, url: ruta, payload, headers: { 'x-ip-prueba': randomUUID(), ...headers } });
    return { estado: r.statusCode, cuerpo: r.body ? r.json() : null, cookie: String(r.headers['set-cookie'] ?? '') };
  };
  const { sesion } = (await pide('POST', '/panel/entrar', {}, { clave: CLAVE })).cuerpo as { sesion: string };
  const landu = (method: Metodo, ruta: string, payload?: object) =>
    pide(method, `/panel/plataforma${ruta}`, { authorization: `Bearer ${sesion}` }, payload);
  const panel = async () => (await landu('GET', '')).cuerpo as PlataformaPanel;
  const entrarCon = async (enlace: string) => {
    const r = await pide('POST', '/zona/entrar', {}, { enlace });
    assert.equal(r.estado, 204);
    const cookie = r.cookie.split(';')[0]!;
    // El correo que lo confirma se comprueba en su prueba: aquí no cuenta.
    await pide('POST', '/zona/condiciones', { cookie }, { version: CONDICIONES_VERSION });
    await avisos.terminar();
    for (let i = buzon.length; i--;) if (buzon[i]!.asunto.startsWith('Has aceptado')) buzon.splice(i, 1);
    return (method: Metodo, ruta: string, payload?: object) => pide(method, `/zona${ruta}`, { cookie }, payload);
  };
  /** Pide el enlace con el correo, como lo haría la persona, y entra con lo que le llega. */
  const entrar = async (correo: string) => {
    await db.pool.query("UPDATE avisos SET creado_at = now() - interval '1 hour'");
    assert.equal((await pide('POST', '/zona/pedir-enlace', {}, { correo: correo.toUpperCase() })).estado, 204);
    await avisos.terminar();
    const carta = buzon.splice(0).find((a) => a.para === correo)!;
    return entrarCon(/entrar#([\w-]{43})/.exec(carta.texto)![1]!);
  };

  try {
    for (const r of ['/retos', `/retos/${randomUUID()}/acciones`, `/altas/${randomUUID()}`])
      assert.equal((await pide('POST', `/panel/plataforma${r}`, {}, {})).estado, 401, r);

    // Dos proveedores piden entrar desde la web y Landu los acepta.
    const alta = (empresa: string, correo: string) => ({
      envioId: randomUUID(),
      empresa,
      ofrece: 'proyectos',
      especialidad: 'Automatizamos la entrada de pedidos.',
      tipo: 'empresa',
      provincia: 'Bizkaia',
      trabajo: 'ambos',
      anos: 10,
      web: 'equipo.example',
      persona: 'Marta Prueba',
      correo,
      aceptaContacto: true,
    });
    const uno = alta('Equipo Uno SL', 'marta@uno.example');
    for (const s of [uno, uno, alta('Equipo Dos', 'marta@dos.example'), alta('Spam', 'x@spam.example')])
      assert.equal((await pide('POST', '/altas', {}, s)).estado, 201);
    assert.equal((await pide('POST', '/altas', {}, { ...uno, aceptaContacto: false })).estado, 400);
    // Una de antes de preguntar por el perfil no rompe el panel.
    const vieja = randomUUID();
    await db.pool.query('INSERT INTO solicitudes_alta (envio_id, datos) VALUES ($1, $2)', [
      vieja,
      {
        empresa: 'Antigua',
        ofrece: 'ambos',
        persona: 'Pau',
        correo: 'pau@antigua.example',
        web: '',
        especialidad: 'X',
      },
    ]);
    assert.equal((await panel()).solicitudes.find((s) => s.empresa === 'Antigua')!.perfil, null);
    await db.pool.query('DELETE FROM solicitudes_alta WHERE envio_id = $1', [vieja]);
    const { solicitudes } = await panel();
    assert.equal(solicitudes.length, 3, 'repetir el envío no la duplica');
    assert.equal(solicitudes[0]!.perfil!.anos, 10);
    assert.equal((await llegan()).length, 3);
    for (const s of solicitudes)
      assert.equal((await landu('POST', `/altas/${s.id}`, { acepta: s.empresa !== 'Spam' })).estado, 204);
    assert.equal((await landu('POST', `/altas/${solicitudes[0]!.id}`, { acepta: true })).estado, 404);
    assert.deepEqual(await llegan(), [
      'marta@dos.example: Ya puedes entrar en Landu',
      'marta@uno.example: Ya puedes entrar en Landu',
    ]);
    const guardados = JSON.stringify((await db.pool.query('SELECT * FROM avisos')).rows);
    assert.equal(guardados.includes('entrar#'), false, 'el enlace no se guarda');

    // Pedir el enlace no dice si el correo existe ni lo manda dos veces seguidas.
    assert.equal((await pide('POST', '/zona/pedir-enlace', {}, { correo: 'nadie@x.example' })).estado, 204);
    assert.equal((await pide('POST', '/zona/pedir-enlace', {}, { correo: 'marta@uno.example' })).estado, 204);
    assert.deepEqual(await llegan(), []);
    const equipoUno = await entrar('marta@uno.example');
    const equipoDos = await entrar('marta@dos.example');

    // Un reto llega de la web y Landu prepara su ficha.
    await pide(
      'POST',
      '/retos',
      {},
      {
        envioId: randomUUID(),
        problema: 'tareas',
        descripcion: 'En Conservas Ñora copiamos pedidos a mano.',
        intentos: '',
        cifras: {},
        costeAnualEur: null,
        quienDecide: '',
        presupuesto: '15_40',
        fechaDecision: '',
        provincia: 'Gipuzkoa',
        sector: 'industria',
        plantilla: '',
        yaComprometido: '',
        nombre: 'Ana Real',
        empresa: 'Conservas Ñora SL',
        email: 'ana@nora.example',
        telefono: '',
        aceptaContacto: true,
      },
    );
    const [entrante] = (await panel()).entrantes;
    assert.equal(entrante!.empresa, 'Conservas Ñora SL');
    const nuevo = {
      entranteId: entrante!.id,
      clienteId: null,
      clienteNuevo: entrante!.empresa,
      ficha: FICHA,
      paraTodos: true,
      proponerAntes: '2099-01-10',
    };
    const delata = { ...nuevo, ficha: { ...FICHA, alcance: 'En Conservas Nora usan Excel.' } };
    assert.equal((await landu('POST', '/retos', delata)).estado, 409, 'la ficha no puede decir de quién es');
    assert.equal((await panel()).empresas.length, 2, 'y no deja un cliente a medias');
    await llegan();
    assert.equal((await landu('POST', '/retos', { ...nuevo, clienteNuevo: '' })).estado, 400);
    const id = ((await landu('POST', '/retos', nuevo)).cuerpo as { id: string }).id;
    assert.equal((await landu('POST', '/retos', nuevo)).estado, 409, 'el mismo reto no se abre dos veces');
    let p = await panel();
    assert.deepEqual(p.entrantes, []);
    assert.deepEqual(
      await llegan(),
      ['ana@nora.example: Tu reto está listo para que lo revises', 'ana@nora.example: Ya puedes entrar en Landu'],
      'quien escribió desde la web recibe su acceso',
    );
    const clienteId = p.empresas.find((e) => e.parte === 'cliente')!.id;
    const acceso = { persona: 'Ana Real', correo: 'Ana@Nora.example' };
    assert.equal((await landu('POST', `/empresas/${clienteId}/accesos`, acceso)).estado, 201);
    const robado = { persona: 'Ana', correo: 'marta@uno.example' };
    assert.equal((await landu('POST', `/empresas/${clienteId}/accesos`, robado)).estado, 409);
    await llegan();
    const cliente = await entrar('ana@nora.example');

    const ruta = `/retos/${id}`;
    const ve = async (quien: typeof cliente) => (await quien('GET', ruta)).cuerpo as RetoAbierto;
    const hace = (quien: typeof cliente, accion: object) => quien('POST', `${ruta}/acciones`, accion);
    const decide = (accion: object) => landu('POST', `${ruta}/acciones`, accion);
    assert.equal((await equipoUno('GET', ruta)).estado, 404, 'sin publicar no existe para los proveedores');
    assert.equal((await hace(equipoUno, { tipo: 'mensaje', candidaturaId: null, texto: 'Hola' })).estado, 404);
    assert.equal((await pide('GET', `/zona${ruta}`)).estado, 401);
    assert.equal((await hace(cliente, { tipo: 'publicar', version: 0 })).estado, 200);
    assert.equal((await hace(cliente, { tipo: 'publicar', version: 1 })).estado, 409);
    assert.deepEqual(await llegan(), ['marta@dos.example: Hay un reto nuevo', 'marta@uno.example: Hay un reto nuevo']);

    // Lo que viaja al proveedor no dice de quién es el reto.
    const anonimo = JSON.stringify([await ve(equipoUno), (await equipoUno('GET', '/inicio')).cuerpo]);
    for (const secreto of ['Ñora', 'Nora', 'Ana Real', clienteId, entrante!.id])
      assert.equal(anonimo.includes(secreto), false, secreto);
    assert.equal(((await equipoUno('GET', '/inicio')).cuerpo as InicioZona).retos[0]!.situacion, 'disponible');

    // Proponen los dos. Landu evalúa antes de que llegue al cliente.
    const conWeb = { ...PROPUESTA, parecido: 'Está en equipouno.com' };
    assert.equal((await hace(cliente, { tipo: 'proponer', propuesta: PROPUESTA })).estado, 409);
    assert.equal((await hace(equipoUno, { tipo: 'evaluar' })).estado, 400, 'evaluar no es cosa suya');
    // El proveedor puede dejar su web: Landu decide si la pasa.
    assert.equal((await hace(equipoUno, { tipo: 'proponer', propuesta: conWeb })).estado, 200);
    const cara = { ...PROPUESTA, cuotaMesCent: 0 };
    assert.equal((await hace(equipoDos, { tipo: 'proponer', propuesta: cara })).estado, 200);
    assert.equal(JSON.stringify(await ve(equipoDos)).includes('Equipo Uno'), false, 'no se ven entre ellos');
    assert.deepEqual((await ve(cliente)).reto.candidaturas, []);
    p = await panel();
    assert.deepEqual(
      p.tareasRetos.map((x) => x.que),
      ['evaluar'],
    );
    await llegan();
    const [c1, c2] = p.retos[0]!.candidaturas.map((c) => c.id) as [string, string];
    const evaluar = { tipo: 'evaluar', candidaturaId: c1, vuelta: 1, resultado: 'presentada', motivo: '' };
    assert.equal((await decide(evaluar)).estado, 200);
    assert.equal((await decide(evaluar)).estado, 409);
    // Si el primer aviso aún no ha salido, el segundo se junta con él: se espera para verlos por separado.
    assert.deepEqual(await llegan(), [
      'ana@nora.example: Tienes una propuesta nueva',
      'marta@uno.example: El cliente ya puede ver tu propuesta',
    ]);
    assert.equal((await decide({ ...evaluar, candidaturaId: c2 })).estado, 200);
    assert.deepEqual(await llegan(), [
      'ana@nora.example: Tienes una propuesta nueva',
      'marta@dos.example: El cliente ya puede ver tu propuesta',
    ]);
    const comparar = await ve(cliente);
    assert.deepEqual(
      comparar.reto.candidaturas.map((c) => c.proveedor),
      [
        { id: '', nombre: 'Proveedor A' },
        { id: '', nombre: 'Proveedor B' },
      ],
    );
    // Solo si es Top Landu: la nota exacta o cuántas valoraciones tiene dirían quién es a quien ya lo conoce.
    assert.deepEqual(comparar.proveedoresTop, []);
    assert.equal((await ve(equipoUno)).clienteTop, false);
    for (const secreto of ['Equipo Uno', 'Marta', 'uno.example'])
      assert.equal(JSON.stringify(comparar).includes(secreto), false, secreto);

    // Una pregunta pasa por Landu.
    await hace(equipoUno, { tipo: 'mensaje', candidaturaId: null, texto: '¿Con qué programa?' });
    assert.deepEqual((await ve(cliente)).reto.mensajes, []);
    const pregunta = (await panel()).retos[0]!.mensajes[0]!.id;
    assert.equal((await decide({ tipo: 'pasar', mensajeId: pregunta, pasa: true })).estado, 200);
    assert.equal((await ve(cliente)).reto.mensajes[0]!.persona, 'Proveedor');
    assert.deepEqual(await llegan(), [
      'ana@nora.example: Tienes un mensaje nuevo',
      'landu: Hay un mensaje por revisar',
    ]);

    // Dos clics a la vez crean un solo proyecto.
    const elegir = { tipo: 'elegir', candidaturaId: c1, vuelta: 1 };
    const dobles = await Promise.all([hace(cliente, elegir), hace(cliente, elegir)]);
    assert.deepEqual(dobles.map((r) => r.estado).sort(), [200, 409]);
    const elegido = await ve(equipoUno);
    assert.equal(elegido.reto.cliente.nombre, 'Conservas Ñora SL');
    assert.equal(JSON.stringify(await ve(equipoDos)).includes('Ñora'), false, 'al que no eligen no se le dice');
    assert.deepEqual(await llegan(), [
      'ana@nora.example: Tienes un acuerdo por leer y aceptar',
      'marta@dos.example: El cliente ha elegido otra propuesta',
      'marta@uno.example: Tienes un acuerdo por leer y aceptar',
    ]);
    const { proyecto } = (await cliente('GET', `/proyectos/${elegido.reto.proyectoId}`)).cuerpo as ProyectoZona;
    assert.deepEqual(
      [proyecto.titulo, proyecto.entregas[0]!.importeCent, proyecto.proveedor.nombre],
      ['Lectura de pedidos', 600_000, 'Equipo Uno SL'],
    );
    assert.match(proyecto.condiciones, /Cuota de 99,00/);

    // El proveedor no acepta el acuerdo: el cliente elige a otro.
    const actua = (quien: typeof cliente, proyectoId: string, version: number, accion: object) =>
      quien('POST', `/proyectos/${proyectoId}/acciones`, { version, accion });
    const cancelar = { tipo: 'cancelar', motivo: 'Sin equipo libre' };
    assert.equal((await actua(equipoUno, proyecto.id, 0, cancelar)).estado, 200);
    const alReabrir = await llegan();
    assert.ok(alReabrir.includes('ana@nora.example: El acuerdo no ha salido adelante: puedes elegir otra propuesta'));
    assert.ok(!alReabrir.some((x) => x.endsWith('Hay un reto nuevo')), 'reabrirlo no lo hace nuevo');
    assert.equal((await hace(cliente, { ...elegir, candidaturaId: c2 })).estado, 200);
    const segundo = (await ve(equipoDos)).reto.proyectoId!;
    assert.notEqual(segundo, proyecto.id);
    assert.equal((await actua(cliente, segundo, 0, { tipo: 'aceptar_acuerdo' })).estado, 200);
    assert.equal((await actua(equipoDos, segundo, 1, { tipo: 'aceptar_acuerdo' })).estado, 200);
    assert.equal((await actua(cliente, segundo, 2, cancelar)).estado, 200);
    assert.equal((await panel()).cancelaciones[0]!.id, segundo);
    const si = { tipo: 'contestar_cancelacion', acepta: true };
    assert.equal((await actua(cliente, segundo, 3, si)).estado, 409);
    assert.equal((await actua(equipoDos, segundo, 3, si)).estado, 200);
    assert.equal((await ve(cliente)).reto.estado, 'elegido', 'un proyecto empezado no reabre el reto');
    await llegan();

    // Un buzón que falla no frena a los demás y se vuelve a intentar.
    averiado = 'marta@uno.example';
    const otro = { ...nuevo, entranteId: null, clienteId, clienteNuevo: '', paraTodos: false };
    const id2 = ((await landu('POST', '/retos', otro)).cuerpo as { id: string }).id;
    for (const e of (await panel()).empresas.filter((x) => x.parte === 'proveedor'))
      await landu('POST', `/retos/${id2}/acciones`, { tipo: 'invitar', proveedorId: e.id });
    assert.equal(
      (await landu('POST', `/retos/${id2}/acciones`, { tipo: 'invitar', proveedorId: clienteId })).estado,
      400,
    );
    await cliente('POST', `/retos/${id2}/acciones`, { tipo: 'publicar', version: 2 });
    assert.deepEqual(await llegan(), [
      'ana@nora.example: Tu reto está listo para que lo revises',
      'marta@dos.example: Landu te invita a un reto',
    ]);
    averiado = '';
    await db.pool.query('UPDATE avisos SET probar_at = now()');
    avisos.empezar();
    assert.deepEqual(await llegan(), ['marta@uno.example: Landu te invita a un reto']);

    // Un aviso que se dio por perdido no impide que salgan los siguientes, aunque sean iguales.
    await db.pool.query(
      `INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta, intentos)
       SELECT id, FALSE, 'El reto se ha cerrado', '', $1, 8 FROM personas WHERE correo = 'ana@nora.example'`,
      [`retos/${id2}`],
    );
    await landu('POST', `/retos/${id2}/acciones`, { tipo: 'cerrar', motivo: 'No hay proveedores que encajen.' });
    assert.deepEqual(await llegan(), ['ana@nora.example: El reto se ha cerrado']);
    const cerrado = (await cliente('GET', `/retos/${id2}`)).cuerpo as RetoAbierto;
    assert.equal(cerrado.reto.motivoCierre, 'No hay proveedores que encajen.');

    // Revisar un mensaje que quedó pendiente en un reto cerrado no vuelve a avisar del cierre.
    const id3 = ((await landu('POST', '/retos', { ...otro, paraTodos: true })).cuerpo as { id: string }).id;
    await cliente('POST', `/retos/${id3}/acciones`, { tipo: 'publicar', version: 0 });
    await equipoUno('POST', `/retos/${id3}/acciones`, { tipo: 'mensaje', candidaturaId: null, texto: '¿Para cuándo?' });
    await cliente('POST', `/retos/${id3}/acciones`, { tipo: 'cerrar', motivo: 'Ya no hace falta' });
    await llegan();
    const suelto = (await panel()).retos.find((r) => r.id === id3)!.mensajes[0]!.id;
    await landu('POST', `/retos/${id3}/acciones`, { tipo: 'pasar', mensajeId: suelto, pasa: true });
    assert.deepEqual(await llegan(), ['ana@nora.example: Tienes un mensaje nuevo']);

    // Quien ya entra como proveedor también puede traer un reto: se abre, pero sin darle acceso con ese correo.
    const deProveedor = await db.pool.query<{ id: string }>(
      `INSERT INTO retos_entrantes (envio_id, problema, datos)
       SELECT gen_random_uuid(), problema, datos || '{"empresa": "Matriz", "email": "marta@dos.example"}' FROM retos_entrantes LIMIT 1
       RETURNING id`,
    );
    const matriz = { ...nuevo, entranteId: deProveedor.rows[0]!.id, clienteNuevo: 'Matriz' };
    assert.equal((await landu('POST', '/retos', matriz)).estado, 201);
    assert.deepEqual((await panel()).empresas.find((e) => e.nombre === 'Matriz')!.correos, []);
    assert.deepEqual(await llegan(), []);

    // Quien no quiere avisos de retos nuevos no los recibe.
    const avisa = async () => ((await equipoUno('GET', '/inicio')).cuerpo as InicioZona).avisos;
    assert.deepEqual(await avisa(), { retos: true, mensajes: true, licitaciones: true });
    assert.equal((await equipoUno('PUT', '/ajustes', { avisos: { inventado: false } })).estado, 400);
    assert.equal((await equipoUno('PUT', '/ajustes', { avisos: { retos: false, mensajes: false } })).estado, 204);
    assert.equal((await equipoUno('PUT', '/ajustes', { avisos: { mensajes: true } })).estado, 204);
    assert.equal((await equipoUno('PUT', '/ajustes', { avisarRetos: true })).estado, 204, 'la web anterior');
    assert.equal((await avisa())!.retos, true);
    assert.equal((await equipoUno('PUT', '/ajustes', { avisarRetos: false })).estado, 204);
    assert.deepEqual(await avisa(), { retos: false, mensajes: true, licitaciones: true });
    const id4 = ((await landu('POST', '/retos', { ...otro, paraTodos: true })).cuerpo as { id: string }).id;
    await llegan();
    await cliente('POST', `/retos/${id4}/acciones`, { tipo: 'publicar', version: 0 });
    assert.deepEqual(await llegan(), ['marta@dos.example: Hay un reto nuevo'], 'a quien no los quiere, no');

    const sinProteger = await db.pool.query(
      "SELECT relname FROM pg_class WHERE relnamespace = $1::regnamespace AND relkind = 'r' AND NOT relrowsecurity",
      [esquema],
    );
    assert.deepEqual(sinProteger.rows, []);
  } finally {
    await app.close();
    await db.close();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.close();
  }
});
