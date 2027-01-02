import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import type { PlataformaPanel, RetoAbierto } from '@landu/contracts';
import { abrirZona } from './zona-prueba';

const url = process.env.DATABASE_URL;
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
  cuotaMesCent: 0,
  entregas: [{ titulo: 'Prueba real', importeCent: 600_000, vence: '2099-02-01', criterios: ['Lee el 90 %'] }],
};

const REVISION = {
  descripcion: 'Texto revisado.',
  cifras: {},
  quienDecide: '',
  presupuesto: '',
  fechaDecision: '',
  soluciones: [],
  preguntas: [],
  ayudas: [],
  comentario: '',
};

async function abrir(nombre: string) {
  const z = await abrirZona(url!, nombre);
  const sql = async <T>(texto: string, valores: unknown[] = []) => (await z.db.pool.query(texto, valores)).rows as T[];
  return {
    ...z,
    sql,
    cuantos: async (donde: string) => (await sql<{ n: number }>(`SELECT count(*)::int AS n FROM ${donde}`))[0]!.n,
    llega: async (nombre: string, hace: string) =>
      (
        await sql<{ id: string }>(
          `INSERT INTO retos_entrantes (envio_id, problema, datos, contacto_at)
           VALUES ($1, 'otro', $2, now() - $3::interval) RETURNING id`,
          [randomUUID(), { nombre }, hace],
        )
      )[0]!.id,
  };
}

test('un reto de la web se borra a los 12 meses del último contacto si no sigue adelante', { skip: !url }, async () => {
  const z = await abrir('borrado_web');
  try {
    const cliente = await z.empresa('Nora de prueba');
    const viejo = await z.llega('viejo', '12 months 1 hour');
    await z.llega('reciente', '11 months 20 days');
    const conFicha = await z.llega('con ficha', '5 years');
    const conIdea = await z.llega('con idea', '5 years');
    const [revisado, entregado, archivado] = [
      await z.llega('revisado', '5 years'),
      await z.llega('entregado', '5 years'),
      await z.llega('archivado', '5 years'),
    ];
    await z.sql("INSERT INTO avisos (entrante_id, da_acceso, asunto, texto, ruta) VALUES ($1, FALSE, '', '', '')", [
      viejo,
    ]);
    await z.sql(
      `INSERT INTO retos (entrante_id, cliente_id, ficha, para_todos, proponer_antes) VALUES ($1, $2, '{}', TRUE, now())`,
      [conFicha, cliente],
    );
    await z.sql(
      `INSERT INTO ideas (empresa_id, envio_id, autor, titulo, descripcion, alcance, origen, entrante_id)
       VALUES ($1, $2, 'Ana', 'x', 'x', 'x', 'zona', $3)`,
      [cliente, randomUUID(), conIdea],
    );
    // Revisarlo o entregar su hoja es seguir en contacto. Archivarlo, no.
    const panel = async (metodo: 'PUT' | 'POST', ruta: string, cuerpo: object) =>
      assert.ok((await z.pide(metodo, `/panel/retos/${ruta}`, z.deLandu, cuerpo)).estado < 300, ruta);
    await panel('PUT', `${revisado}/revision`, REVISION);
    await panel('POST', `${entregado}/hoja`, REVISION);
    await panel('PUT', `${archivado}/archivado`, { archivado: true });

    await z.borrado.alDia();
    await z.borrado.alDia();
    const quedan = await z.sql<{ n: string }>("SELECT datos->>'nombre' AS n FROM retos_entrantes ORDER BY 1");
    assert.deepEqual(
      quedan.map((r) => r.n),
      ['con ficha', 'con idea', 'entregado', 'reciente', 'revisado'],
    );
    assert.equal(await z.cuantos('avisos WHERE entrante_id IS NOT NULL'), 0);
  } finally {
    await z.cerrar();
  }
});

test('al año de cerrarse un reto se borran las propuestas no elegidas', { skip: !url }, async () => {
  const z = await abrir('borrado_propuestas');
  try {
    const clienteId = await z.empresa('Nora de prueba');
    const [unoId, dosId] = [await z.empresa('Uno', 'proveedor'), await z.empresa('Dos', 'proveedor')];
    const ana = await z.acceso(clienteId, 'Ana');
    const [uno, dos] = [await z.acceso(unoId, 'Marta'), await z.acceso(dosId, 'Luis')];
    /** Un reto con una propuesta y una pregunta de cada proveedor. */
    const conPropuestas = async () => {
      const ficha = { entranteId: null, clienteId, clienteNuevo: '', ficha: FICHA, paraTodos: true };
      const { id } = (await z.landu('/retos', { ...ficha, proponerAntes: '2099-01-10' })) as { id: string };
      const hace = async (quien: typeof ana, accion: object) => {
        const r = await quien('POST', `/retos/${id}/acciones`, accion);
        assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      };
      await hace(ana, { tipo: 'publicar', version: 0 });
      for (const quien of [uno, dos]) {
        await hace(quien, { tipo: 'proponer', propuesta: PROPUESTA });
        await hace(quien, { tipo: 'mensaje', candidaturaId: null, texto: '¿Con qué programa?' });
      }
      const reto = ((await z.landu('')) as PlataformaPanel).retos.find((r) => r.id === id)!;
      const suya = (empresa: string) => reto.candidaturas.find((c) => c.proveedor.id === empresa)!.id;
      const evaluar = { tipo: 'evaluar', vuelta: 1, resultado: 'presentada', motivo: '' };
      await z.landu(`/retos/${id}/acciones`, { ...evaluar, candidaturaId: suya(unoId) });
      return { id, hace, suya };
    };
    const pasa = (id: string, hace: string) =>
      z.sql('UPDATE retos SET cerrado_at = now() - $2::interval WHERE id = $1', [id, hace]);
    const cerrado = async (id: string) =>
      (await z.sql<{ si: boolean }>('SELECT cerrado_at IS NOT NULL AS si FROM retos WHERE id = $1', [id]))[0]!.si;

    const elegido = await conPropuestas();
    const sinElegir = await conPropuestas();
    const abierto = await conPropuestas();
    const elegir = { tipo: 'elegir', candidaturaId: elegido.suya(unoId), vuelta: 1 };
    await elegido.hace(ana, elegir);
    await sinElegir.hace(ana, { tipo: 'cerrar', motivo: 'Lo dejamos.' });
    assert.deepEqual(
      [await cerrado(elegido.id), await cerrado(sinElegir.id), await cerrado(abierto.id)],
      [true, true, false],
    );

    // Si el acuerdo no sale y el reto se reabre, el plazo deja de contar.
    const { reto } = (await ana('GET', `/retos/${elegido.id}`)).cuerpo as RetoAbierto;
    const cancelar = { version: 0, accion: { tipo: 'cancelar', motivo: 'Sin equipo libre' } };
    assert.equal((await uno('POST', `/proyectos/${reto.proyectoId}/acciones`, cancelar)).estado, 200);
    assert.equal(await cerrado(elegido.id), false);
    // Aunque la versión anterior del servicio dejara una fecha vieja, cuenta desde que se elige.
    await pasa(elegido.id, '3 years');
    await elegido.hace(ana, elegir);
    await z.borrado.alDia();
    assert.equal(await z.cuantos('candidaturas'), 6);
    // Y si no dejó ninguna, desde hoy.
    await z.sql('UPDATE retos SET cerrado_at = NULL WHERE id = $1', [sinElegir.id]);
    await z.borrado.alDia();
    assert.equal(await cerrado(sinElegir.id), true);

    await pasa(elegido.id, '11 months 20 days');
    await pasa(sinElegir.id, '11 months 20 days');
    await z.borrado.alDia();
    assert.equal(await z.cuantos('candidaturas'), 6, 'antes de un año no se borra ninguna');

    await pasa(elegido.id, '12 months 1 hour');
    await pasa(sinElegir.id, '12 months 1 hour');
    await z.borrado.alDia();
    const quedan = await z.sql<{ id: string }>('SELECT id FROM candidaturas');
    assert.deepEqual(
      quedan.map((c) => c.id).sort(),
      [elegido.suya(unoId), abierto.suya(unoId), abierto.suya(dosId)].sort(),
    );
    assert.equal(await z.cuantos('propuestas'), 3);
    assert.equal(await z.cuantos('reto_mensajes'), 3);
    // Lo demás sigue funcionando: el cliente abre sus retos, y quien no fue elegido ya no ve ese.
    for (const r of [elegido, sinElegir]) assert.equal((await ana('GET', `/retos/${r.id}`)).estado, 200);
    assert.equal((await uno('GET', `/retos/${elegido.id}`)).estado, 200);
    assert.equal((await dos('GET', `/retos/${elegido.id}`)).estado, 404);
  } finally {
    await z.cerrar();
  }
});

test('lo demás se borra a su plazo, y lo que sigue en uso se queda', { skip: !url }, async () => {
  const z = await abrir('borrado_resto');
  try {
    const empresa = await z.empresa('Nora de prueba');
    const ana = await z.acceso(empresa, 'Ana Ruiz', 'ana@nora.example');
    const solicitud = (quien: string, hace: string | null, de: string | null = null) =>
      z.sql(
        `INSERT INTO solicitudes_alta (envio_id, datos, recibida_at, resuelta_at, empresa_id)
         VALUES ($1, $2, now() - interval '3 years', now() - $3::interval, $4)`,
        [randomUUID(), { quien }, hace, de],
      );
    await solicitud('rechazada hace mucho', '6 months 1 hour');
    await solicitud('rechazada hace poco', '5 months 20 days');
    await solicitud('sin resolver', null);
    await solicitud('aceptada', '3 years', empresa);

    const persona = async (correo: string, hace: string, origen = 'dominio') =>
      (
        await z.sql<{ id: string }>(
          `INSERT INTO personas (empresa_id, nombre, correo, papel, origen, creada_at)
           VALUES ($1, 'Luis', $2, 'equipo', $3, now() - $4::interval) RETURNING id`,
          [empresa, correo, origen, hace],
        )
      )[0]!.id;
    const enlace = (de: string, caduca: string, usado = false) =>
      z.sql(
        `INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at, persona_id, usado_at)
         VALUES ($1, $2, 'Luis', now() + $3::interval, $4, CASE WHEN $5 THEN now() - interval '1 year' END)`,
        [Buffer.from(randomUUID()), empresa, caduca, de, usado],
      );
    const esperando = await persona('esperando@nora.example', '31 days');
    await z.sql("INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta) VALUES ($1, TRUE, 'enlace', '', '')", [
      esperando,
    ]);
    const invitado = await persona('invitado@nora.example', '31 days', 'empresa');
    await enlace(invitado, '-1 hour');
    await enlace(invitado, '-1 year', true);
    const nunca = await persona('nunca@nora.example', '31 days');
    await enlace(nunca, '-1 day');
    await enlace(await persona('otra-vez@nora.example', '31 days'), '1 day');
    await persona('reciente@nora.example', '29 days');

    const conexion = (
      await z.sql<{ id: string }>(
        "INSERT INTO conexiones (persona_id, cliente_id, nombre) VALUES ($1, 'x', 'Claude') RETURNING id",
        [invitado],
      )
    )[0]!.id;
    for (const caduca of ['-1 hour', '1 hour']) {
      const clave = () => Buffer.from(randomUUID());
      const vence = `now() + interval '${caduca}'`;
      await z.sql(`INSERT INTO conexion_solicitudes VALUES ($1, '{}', ${vence})`, [clave()]);
      await z.sql(`INSERT INTO conexion_codigos VALUES ($1, $2, '{}', ${vence})`, [clave(), conexion]);
      await z.sql(`INSERT INTO conexion_llaves VALUES ($1, $2, 'acceso', ${vence})`, [clave(), conexion]);
    }

    await z.sql(
      `INSERT INTO avisos (da_acceso, asunto, texto, ruta, creado_at, enviado_at)
       VALUES (FALSE, 'viejo', '', '', now() - interval '31 days', now()), (FALSE, 'reciente', '', '', now() - interval '29 days', now())`,
    );
    await z.sql(
      `INSERT INTO sesiones (sesion_hash, empresa_id, persona, caduca_at) VALUES ('\\x01', $1, 'x', now() - interval '1 hour')`,
      [empresa],
    );

    await z.borrado.alDia();
    const lista = async (sql: string) => (await z.sql<{ v: string }>(sql)).map((r) => r.v);
    assert.deepEqual(await lista("SELECT datos->>'quien' AS v FROM solicitudes_alta ORDER BY 1"), [
      'aceptada',
      'rechazada hace poco',
      'sin resolver',
    ]);
    assert.deepEqual(await lista('SELECT correo AS v FROM personas ORDER BY 1'), [
      'ana@nora.example',
      'esperando@nora.example',
      'invitado@nora.example',
      'otra-vez@nora.example',
      'reciente@nora.example',
    ]);
    assert.equal(await z.cuantos("avisos WHERE asunto = 'viejo'"), 0);
    assert.equal(await z.cuantos("avisos WHERE asunto = 'reciente'"), 1);
    assert.equal(await z.cuantos('sesiones WHERE caduca_at < now()'), 0);
    assert.equal(await z.cuantos("accesos WHERE persona = 'Luis' AND usado_at IS NULL"), 1, 'el que aún vale se queda');
    assert.equal(await z.cuantos("accesos WHERE persona = 'Luis' AND usado_at IS NOT NULL"), 1, 'y el usado, también');
    for (const t of ['solicitudes', 'codigos', 'llaves']) assert.equal(await z.cuantos(`conexion_${t}`), 1, t);
    assert.equal((await ana('GET', '/inicio')).estado, 200, 'quien está dentro sigue dentro');
  } finally {
    await z.cerrar();
  }
});

test('quien pide un plan se borra a los 30 días, o al año si quiere novedades', { skip: !url }, async () => {
  const z = await abrir('borrado_planes');
  try {
    const pide = (quien: string, hace: string, permiso: string | null = null) =>
      z.sql(
        `INSERT INTO planes_pedidos (envio_id, correo, plan, pedido_at, novedades_at, novedades_texto)
         VALUES ($1, $2, 'pedidos-por-correo', now() - $3::interval, now() - $4::interval, CASE WHEN $4 IS NOT NULL THEN 'v' END)`,
        [randomUUID(), quien, hace, permiso],
      );
    await pide('sin permiso, viejo', '30 days 1 hour');
    await pide('sin permiso, reciente', '29 days');
    await pide('con permiso', '11 months 21 days', '11 months 20 days');
    await pide('con permiso caducado', '13 months', '12 months 1 hour');
    await z.borrado.alDia();
    const quedan = await z.sql<{ correo: string }>('SELECT correo FROM planes_pedidos ORDER BY 1');
    assert.deepEqual(
      quedan.map((p) => p.correo),
      ['con permiso', 'sin permiso, reciente'],
    );
  } finally {
    await z.cerrar();
  }
});

test('si una regla falla, las demás siguen', { skip: !url }, async () => {
  const z = await abrir('borrado_fallo');
  try {
    await z.sql('ALTER TABLE retos_entrantes RENAME TO retos_entrantes_rota');
    await z.sql(
      `INSERT INTO solicitudes_alta (envio_id, datos, resuelta_at) VALUES ($1, '{}', now() - interval '1 year')`,
      [randomUUID()],
    );
    await z.borrado.alDia();
    assert.equal(await z.cuantos('solicitudes_alta'), 0);
    await z.sql('ALTER TABLE retos_entrantes_rota RENAME TO retos_entrantes');
  } finally {
    await z.cerrar();
  }
});
