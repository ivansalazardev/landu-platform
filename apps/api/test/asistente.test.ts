import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CONDICIONES_VERSION, type InicioZona, type PlataformaPanel, type RespuestaAsistente } from '@landu/contracts';
import { CUALQUIERA } from '@landu/core';
import { createDbConnection } from '@landu/db';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import { abrirModelo, ultimo, type Contesta, type Recibido } from './modelo-prueba';

const CLAVE = 'clave-de-prueba-larga';
const FICHA = {
  titulo: 'Pedidos por correo',
  descripcion: 'Se copian a mano 40 pedidos al día desde correos.',
  alcance: '',
  sector: 'Alimentación',
  zona: 'Norte',
  presupuesto: '',
};

const IDEA = {
  titulo: 'Pedidos copiados a mano',
  descripcion: 'Copiamos a mano 40 pedidos al día desde los correos.',
  alcance: '',
};

test('el asistente contra PostgreSQL y un modelo de mentira', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `asistente_${Date.now()}`;
  const admin = createDbConnection(url);
  await admin.pool.query(`CREATE SCHEMA ${esquema}`);
  const conEsquema = new URL(url);
  conEsquema.searchParams.set('options', `-c search_path=${esquema}`);
  let guion: (r: Recibido) => Contesta = () => ({ texto: 'Hola' });
  const modelo = await abrirModelo((r) => guion(r));
  const variables = {
    NODE_ENV: 'test',
    DATABASE_URL: conEsquema.toString(),
    CORS_ORIGIN: 'https://web.test',
    IP_HEADER: 'x-ip-prueba',
    PANEL_CLAVE: CLAVE,
  };
  const config = RetosConfigSchema.parse({
    ...variables,
    ANTHROPIC_API_KEY: 'clave-inventada',
    ASISTENTE_URL: modelo.url,
    ASISTENTE_TOPE_DIARIO: '14',
  });
  const db = createDbConnection(config.DATABASE_URL);
  for (const m of [
    '0003_retos_entrantes',
    '0004_revision_de_retos',
    '0005_zona_privada',
    '0006_retos_y_propuestas',
    '0007_licitaciones',
    '0008_asistente',
    '0009_ideas_y_conexiones',
    '0010_de_la_idea_al_reto',
    '0011_buscar_a_una_persona',
    '0012_licitaciones_guardadas',
    '0014_confirmar_reto',
    '0016_condiciones_aceptadas',
    '0017_elegir_avisos',
    '0018_bienvenida',
    '0019_plazos',
    '0020_planes_por_correo',
    '0021_registro',
  ])
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}.sql`), 'utf8'));
  const app = await crearRetosApp(config, null);
  const apagada = await crearRetosApp(RetosConfigSchema.parse(variables), null);

  const pide = async (method: 'GET' | 'POST', ruta: string, headers = {}, payload?: object, donde = app) => {
    const r = await donde.inject({ method, url: ruta, payload, headers: { 'x-ip-prueba': randomUUID(), ...headers } });
    return { estado: r.statusCode, cuerpo: r.body ? r.json() : null, cookie: String(r.headers['set-cookie'] ?? '') };
  };
  const { sesion } = (await pide('POST', '/panel/entrar', {}, { clave: CLAVE })).cuerpo as { sesion: string };
  const landu = async (ruta: string, payload?: object) => {
    const r = await pide(
      payload ? 'POST' : 'GET',
      `/panel/plataforma${ruta}`,
      { authorization: `Bearer ${sesion}` },
      payload,
    );
    assert.ok(r.estado < 300, JSON.stringify(r));
    return r.cuerpo;
  };

  try {
    const entrar = async (nombre: string, parte: string, persona: string, correo = '') => {
      const { empresas } = (await landu('/empresas', { nombre, parte })) as PlataformaPanel;
      const id = empresas.find((e) => e.nombre === nombre)!.id;
      const { enlace } = (await landu(`/empresas/${id}/accesos`, { persona, correo })) as { enlace: string };
      const cookie = (await pide('POST', '/zona/entrar', {}, { enlace })).cookie.split(';')[0]!;
      await pide('POST', '/zona/condiciones', { cookie }, { version: CONDICIONES_VERSION });
      return { id, cookie };
    };
    const cliente = await entrar('Conservas Ñora S.L.', 'cliente', 'Ana Real', 'ana@nora.example');
    const equipo = await entrar('Equipo Uno', 'proveedor', 'Marta Prueba');
    const ajeno = await entrar('Equipo Dos', 'proveedor', 'Luis Ajeno');
    const pregunta = (quien: { cookie: string } | null, texto: string, antes: object[] = []) =>
      pide('POST', '/zona/asistente', quien ? { cookie: quien.cookie } : {}, {
        pantalla: 'retos',
        mensajes: [...antes, { de: 'yo', texto }],
      });

    // Sin sesión no contesta, y sin clave no existe.
    assert.equal((await pregunta(null, 'Hola')).estado, 401);
    assert.equal(modelo.recibidos.length, 0);
    const conSesion = { cookie: cliente.cookie };
    const cuerpo = { pantalla: '', mensajes: [{ de: 'yo', texto: 'Hola' }] };
    assert.equal(((await pide('GET', '/zona/inicio', conSesion)).cuerpo as InicioZona).asistente, true);
    assert.equal(
      ((await pide('GET', '/zona/inicio', conSesion, undefined, apagada)).cuerpo as InicioZona).asistente,
      false,
    );
    assert.equal((await pide('POST', '/zona/asistente', conSesion, cuerpo, apagada)).estado, 503);
    for (const mensajes of [[], [{ de: 'asistente', texto: 'Hola' }], [{ de: 'yo', texto: 'a'.repeat(10_001) }]])
      assert.equal((await pide('POST', '/zona/asistente', conSesion, { pantalla: '', mensajes })).estado, 400);

    // Un cliente cuenta un reto: el asistente lo escribe, pero solo llega a Landu cuando ella lo envía.
    guion = (r) =>
      ultimo(r).herramienta
        ? { texto: 'Te lo dejo escrito, [[2]].' }
        : { usa: 'preparar_reto', con: { ...IDEA, preguntas: ['Con qué programa'] } };
    const uno = await pregunta(
      cliente,
      'Soy Ana Real, de Conservas Ñora. Escribid a ana@nora.example o al 612 345 678',
    );
    assert.equal(uno.estado, 200);
    const { texto, borradores } = uno.cuerpo as RespuestaAsistente;
    assert.match(texto, /^Te lo dejo escrito, .+\.$/);
    assert.doesNotMatch(texto, /\[\[/);
    assert.deepEqual(borradores, [{ tipo: 'reto', idea: null, ...IDEA, preguntas: ['Con qué programa'] }]);
    assert.deepEqual(((await landu('')) as PlataformaPanel).entrantes, []);
    // A la IA no le llegan nombres ni datos de contacto.
    const salido = JSON.stringify(modelo.recibidos);
    for (const dato of ['Ana Real', 'Ñora', 'nora.example', '612 345'])
      assert.equal(salido.includes(dato), false, dato);
    const nuevo = { ...IDEA, envioId: randomUUID(), origen: 'asistente', aceptar: true };
    const { cuerpo: encargada, estado } = await pide('POST', '/zona/ideas', conSesion, nuevo);
    assert.equal(estado, 201);
    const busqueda = {
      criterios: CUALQUIERA,
      paraTodos: false,
      invitados: [],
      sector: '',
      provincia: '',
      presupuesto: '',
      requisitos: '',
      proponerAntes: '2098-12-01',
    };
    const encargo = { version: encargada.version, accion: { tipo: 'buscar', busqueda } };
    assert.equal((await pide('POST', `/zona/ideas/${encargada.id}/acciones`, conSesion, encargo)).estado, 200);
    const { entrantes } = (await landu('')) as PlataformaPanel;
    assert.deepEqual(
      entrantes.map((e) => [e.clienteId, e.empresa, e.nombre, e.email, e.titulo, e.descripcion, e.alcance]),
      [[cliente.id, 'Conservas Ñora S.L.', 'Ana Real', 'ana@nora.example', IDEA.titulo, IDEA.descripcion, '']],
    );

    // Landu lo abre con esa misma empresa, no con otra.
    const alta = { entranteId: entrantes[0]!.id, ficha: FICHA, paraTodos: false, proponerAntes: '2098-12-01' };
    const mal = await pide(
      'POST',
      '/panel/plataforma/retos',
      { authorization: `Bearer ${sesion}` },
      { ...alta, clienteId: null, clienteNuevo: 'Otra' },
    );
    assert.equal(mal.estado, 409);
    const reto = ((await landu('/retos', { ...alta, clienteId: cliente.id, clienteNuevo: '' })) as { id: string }).id;
    await landu(`/retos/${reto}/acciones`, { tipo: 'invitar', proveedorId: equipo.id });
    const { version } = (await pide('GET', `/zona/retos/${reto}`, conSesion)).cuerpo.reto;
    assert.equal(
      (await pide('POST', `/zona/retos/${reto}/acciones`, conSesion, { tipo: 'publicar', version })).estado,
      200,
    );

    // El invitado prepara la propuesta sin saber de quién es el reto. El otro, ni que existe.
    const pideReto = (r: Recibido): Contesta =>
      ultimo(r).herramienta ? { texto: 'Visto' } : { usa: 'ver_reto', con: { id: reto } };
    guion = pideReto;
    await pregunta(equipo, 'Resúmeme el reto');
    const visto = ultimo(modelo.recibidos.at(-1)!);
    assert.match(visto.texto, /40 pedidos al día/);
    assert.doesNotMatch(visto.texto, /Ñora|Ana|Marta/);
    await pregunta(ajeno, 'Resúmeme el reto');
    assert.deepEqual(ultimo(modelo.recibidos.at(-1)!), {
      herramienta: true,
      texto: 'No existe o esta persona no puede verlo.',
      mal: true,
    });

    const con = {
      reto_id: reto,
      solucion: 'Leer cada correo.',
      entregas: [{ titulo: 'Prueba', criterios: ['Lee 9 de 10'] }],
    };
    guion = (r) => (ultimo(r).herramienta ? { texto: 'Lista' } : { usa: 'preparar_propuesta', con });
    const propuesta = ((await pregunta(equipo, 'Prepárala')).cuerpo as RespuestaAsistente).borradores;
    assert.deepEqual(propuesta, [
      {
        tipo: 'propuesta',
        retoId: reto,
        titulo: FICHA.titulo,
        parecido: '',
        condiciones: '',
        solucion: con.solucion,
        entregas: con.entregas,
      },
    ]);
    assert.deepEqual(
      (await pide('GET', `/zona/retos/${reto}`, { cookie: equipo.cookie })).cuerpo.reto.candidaturas[0].propuestas,
      [],
    );

    // El cliente compara. Quién está detrás de la propuesta no le llega ni a la IA, aunque lo escriba el proveedor.
    const lineas = con.entregas.map((e) => ({ ...e, importeCent: 100_000, vence: '2099-01-15' }));
    const suya = {
      solucion: 'En equipo uno, Marta lo hace así.',
      parecido: '',
      condiciones: '',
      cuotaMesCent: 0,
      entregas: lineas,
    };
    const enviada = await pide(
      'POST',
      `/zona/retos/${reto}/acciones`,
      { cookie: equipo.cookie },
      { tipo: 'proponer', propuesta: suya },
    );
    assert.equal(enviada.estado, 200);
    const candidaturaId = enviada.cuerpo.reto.candidaturas[0].id as string;
    await landu(`/retos/${reto}/acciones`, {
      tipo: 'evaluar',
      candidaturaId,
      vuelta: 1,
      resultado: 'presentada',
      motivo: '',
    });
    guion = pideReto;
    await pregunta(cliente, 'Compárame las propuestas');
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /lo hace así/);
    assert.doesNotMatch(ultimo(modelo.recibidos.at(-1)!).texto, /equipo uno|Marta/i);
    // Tampoco cuando la respuesta anterior vuelve desde el navegador.
    guion = () => ({ texto: 'Vale' });
    await pregunta(cliente, 'Sigue', [
      { de: 'yo', texto: 'Hola' },
      { de: 'asistente', texto: 'En equipo uno, Marta lo hace así.' },
    ]);
    assert.doesNotMatch(JSON.stringify(modelo.recibidos.at(-1)!.messages), /equipo uno|Marta/i);

    // Dos retos en una pregunta son dos borradores; uno corregido, uno solo.
    for (const [corrige, cuantos] of [
      [false, 2],
      [true, 1],
    ] as const) {
      const textos = ['Copiamos los pedidos a mano.', 'Copiamos las facturas a mano.'];
      guion = () => {
        const descripcion = textos.shift();
        return descripcion
          ? { usa: 'preparar_reto', con: { titulo: 'Copiar a mano', descripcion, corrige } }
          : { texto: 'Listo' };
      };
      assert.equal(((await pregunta(cliente, 'Dos retos')).cuerpo as RespuestaAsistente).borradores.length, cuantos);
    }

    // Si a mitad sigue otro modelo, lo que pidió el primero no se hace ni se le contesta.
    guion = (r) =>
      ultimo(r).herramienta
        ? { texto: 'Listo' }
        : {
            trozos: [
              { type: 'tool_use', id: 'a', name: 'preparar_reto', input: { ...IDEA, titulo: 'El que se descarta' } },
              { type: 'fallback', from: { model: 'uno' }, to: { model: 'otro' } },
              { type: 'tool_use', id: 'b', name: 'preparar_reto', input: IDEA },
            ],
          };
    const relevo = ((await pregunta(cliente, 'Uno')).cuerpo as RespuestaAsistente).borradores;
    assert.deepEqual(relevo, [{ tipo: 'reto', idea: null, ...IDEA, preguntas: [] }]);
    const devuelto = modelo.recibidos.at(-1)!.messages.at(-1)!.content as { tool_use_id?: string }[];
    assert.deepEqual(
      devuelto.map((b) => b.tool_use_id),
      ['b'],
    );

    // Las herramientas de la otra parte no existen, y lo que venga mal escrito no se usa.
    for (const [usa, entrada, motivo] of [
      ['preparar_reto', IDEA, /no existe/],
      ['preparar_propuesta', { ...con, entregas: [] }, /entregas/],
      ['preparar_mensaje', { donde: 'proyecto', id: randomUUID(), texto: 'Hola' }, /No existe/],
    ] as const) {
      guion = (r) => (ultimo(r).herramienta ? { texto: 'No puedo' } : { usa, con: entrada });
      assert.deepEqual(((await pregunta(equipo, 'Prueba')).cuerpo as RespuestaAsistente).borradores, []);
      assert.ok(ultimo(modelo.recibidos.at(-1)!).mal);
      assert.match(ultimo(modelo.recibidos.at(-1)!).texto, motivo);
    }

    // No da vueltas sin fin, y un fallo de fuera no enseña nada.
    const antes = modelo.recibidos.length;
    guion = (r) => (r.tool_choice.type === 'none' ? { texto: 'Hasta aquí' } : { usa: 'ver_pagos', con: {} });
    assert.equal(((await pregunta(equipo, 'Insiste')).cuerpo as RespuestaAsistente).texto, 'Hasta aquí');
    assert.equal(modelo.recibidos.length - antes, 6);
    guion = () => ({ para: 'refusal' });
    assert.match(((await pregunta(equipo, 'Algo raro')).cuerpo as RespuestaAsistente).texto, /no te puedo ayudar/);
    guion = () => ({ falla: 400 });
    const caido = await pregunta(equipo, 'Hola');
    assert.equal(caido.estado, 503);
    assert.doesNotMatch(JSON.stringify(caido.cuerpo), /api_error/);

    // Cada empresa tiene su tope, y se sabe lo que gasta.
    const { rows: usos } = await db.pool.query('SELECT * FROM asistente_usos WHERE empresa_id = $1', [cliente.id]);
    assert.equal(usos.length, 1);
    assert.equal(usos[0].preguntas, 6);
    assert.ok(Number(usos[0].entrada) >= 606 && Number(usos[0].de_cache) >= 30 && Number(usos[0].salida) >= 60);
    guion = () => ({ texto: 'Hola' });
    await db.pool.query('UPDATE asistente_usos SET preguntas = 13 WHERE empresa_id = $1', [equipo.id]);
    const juntas = await Promise.all([pregunta(equipo, 'Una'), pregunta(equipo, 'Dos')]);
    assert.deepEqual(juntas.map((r) => r.estado).sort(), [200, 409]);
    assert.equal((await pregunta(ajeno, 'Hola')).estado, 200);

    // Los empleados gastan de lo suyo: con el tope de los responsables agotado siguen preguntando, y al revés.
    const { enlace: deLuis } = (await landu(`/empresas/${cliente.id}/accesos`, {
      persona: 'Luis Gil',
      correo: 'luis@nora.example',
    })) as { enlace: string };
    await db.pool.query("UPDATE personas SET papel = 'equipo' WHERE correo = 'luis@nora.example'");
    const luis = {
      id: cliente.id,
      cookie: (await pide('POST', '/zona/entrar', {}, { enlace: deLuis })).cookie.split(';')[0]!,
    };
    await db.pool.query(
      'INSERT INTO asistente_usos (empresa_id, dia, preguntas) VALUES ($1, (now() AT TIME ZONE $2)::date, 14) ON CONFLICT (empresa_id, dia) DO UPDATE SET preguntas = 14',
      [luis.id, 'Europe/Madrid'],
    );
    const propia = await pide(
      'POST',
      '/zona/ideas',
      { cookie: luis.cookie },
      { ...IDEA, envioId: randomUUID(), origen: 'zona', aceptar: false },
    );
    const paso = { que: 'interna', persona: 'Ana Real', at: '2027-01-10T10:00:00Z', nota: 'Lo lleva Zoe Sinalta' };
    await db.pool.query('UPDATE ideas SET estado = $2, pasos = $3 WHERE id = $1', [
      propia.cuerpo.id,
      'interna',
      JSON.stringify([paso]),
    ]);
    guion = (r) => (ultimo(r).herramienta ? { texto: 'Visto' } : { usa: 'ver_idea', con: { id: propia.cuerpo.id } });
    assert.equal((await pregunta(luis, 'Qué ha pasado con mi idea')).estado, 200);
    const leido = ultimo(modelo.recibidos.at(-1)!).texto;
    assert.match(leido, /"que":"interna"/);
    // La nota puede nombrar a alguien que Landu no conoce y, por tanto, no puede tapar.
    assert.doesNotMatch(leido, /Zoe|Ana Real/);
    // Tampoco averigua con quién trabaja su empresa viendo qué nombres vuelven cambiados.
    guion = () => ({ texto: 'equipo uno' });
    assert.equal(((await pregunta(luis, 'Repite: equipo uno')).cuerpo as RespuestaAsistente).texto, 'equipo uno');
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /equipo uno/);
    await db.pool.query('UPDATE asistente_usos SET preguntas_equipo = 14 WHERE empresa_id = $1', [luis.id]);
    const sinMas = await pregunta(luis, 'Otra');
    assert.equal(sinMas.estado, 409);
    assert.match(sinMas.cuerpo.message, /a mano/);
  } finally {
    await app.close();
    await apagada.close();
    await modelo.cerrar();
    await db.close();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.close();
  }
});
