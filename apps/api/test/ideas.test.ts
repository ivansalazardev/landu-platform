import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import type { InicioZona, PersonasZona, PlataformaPanel, ProyectoZona } from '@landu/contracts';
import { CUALQUIERA, type EstadoReto, type Idea, type RetoZona } from '@landu/core';
import { novedadDeIdea } from '../src/zona/avisos';
import { abrirZona } from './zona-prueba';

const TEXTO = {
  titulo: 'Partes copiados a mano',
  descripcion: 'Cada día copiamos unos 40 partes de papel a una hoja de cálculo.',
  alcance: '',
};
const BUSQUEDA = {
  criterios: CUALQUIERA,
  paraTodos: true,
  invitados: [] as string[],
  sector: 'industria',
  provincia: 'Bizkaia',
  presupuesto: '15_40',
  requisitos: '',
  proponerAntes: '2098-12-01',
};
const buscar = (mas: object = {}) => ({ tipo: 'buscar', busqueda: { ...BUSQUEDA, ...mas } });
const nueva = (mas: object = {}) => ({ ...TEXTO, envioId: randomUUID(), origen: 'zona', aceptar: false, ...mas });

test('las ideas de los empleados, contra PostgreSQL', async (t) => {
  if (!process.env.DATABASE_URL) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const z = await abrirZona(process.env.DATABASE_URL, 'ideas');
  try {
    const nora = await z.empresa('Conservas Ñora S.L.');
    const ana = await z.acceso(nora, 'Ana Real', 'ana@nora.example');
    const sinCorreo = await z.acceso(nora, 'Pía Sin Correo');
    const otra = await z.acceso(await z.empresa('Talleres Dos'), 'Eva Otra', 'eva@gmail.com');
    const uno = await z.empresa('Equipo Uno', 'proveedor');
    const proveedor = await z.acceso(uno, 'Marta', 'marta@uno.example');

    // Un empleado no entra hasta que un responsable abre la puerta a los correos de la empresa.
    assert.equal(await z.entrar('luis.gil@nora.example'), null);
    assert.equal((await otra('PUT', '/dominio', { activo: true })).estado, 409, 'un correo personal no vale');
    assert.equal((await sinCorreo('PUT', '/dominio', { activo: true })).estado, 409);
    assert.equal((await proveedor('PUT', '/dominio', { activo: true })).estado, 404);
    assert.equal(((await ana('PUT', '/dominio', { activo: true })).cuerpo as PersonasZona).dominio, 'nora.example');
    assert.equal(await z.entrar('luis.gil@otra.example'), null);
    const luis = (await z.entrar('luis.gil@nora.example'))!;
    const inicio = (await luis('GET', '/inicio')).cuerpo as InicioZona;
    assert.deepEqual([inicio.yo.persona, inicio.yo.papel, inicio.conexion], ['Luis Gil', 'equipo', null]);
    assert.equal((await luis('PUT', '/ajustes', { nombre: 'Luis Gil Mora' })).estado, 204);
    // Quien firma acuerdos no se cambia el nombre, ni en el cliente ni en el proveedor.
    for (const firma of [ana, proveedor])
      assert.equal((await firma('PUT', '/ajustes', { nombre: 'Otra Persona' })).estado, 403);
    // Escribir el correo de otro no lo mete en el equipo: hace falta abrir el enlace que le llega.
    for (const correo of ['inventado@nora.example', 'pedidos@nora.example'])
      await z.pide('POST', '/zona/pedir-enlace', {}, { correo });
    assert.deepEqual(
      ((await ana('GET', '/personas')).cuerpo as PersonasZona).personas.map((p) => p.correo),
      ['ana@nora.example', 'luis.gil@nora.example'],
    );
    // Otra empresa no puede quedarse con el dominio.
    const dos = await z.acceso(await z.empresa('Se hace pasar'), 'Xabi', 'x@nora.example');
    assert.equal((await dos('PUT', '/dominio', { activo: true })).estado, 409);

    // Quien solo propone no llega a nada más de la empresa, aunque pida la dirección.
    const id = randomUUID();
    for (const [metodo, ruta, cuerpo] of [
      ['GET', '/pagos'],
      ['GET', '/relaciones'],
      ['PUT', `/relaciones/${id}`, { confianza: true }],
      ['GET', `/retos/${id}`],
      ['POST', `/retos/${id}/acciones`, { tipo: 'publicar', version: 0 }],
      ['GET', `/proyectos/${id}`],
      ['POST', `/proyectos/${id}/acciones`, { version: 0, accion: { tipo: 'aceptar_acuerdo' } }],
      ['GET', '/personas'],
      ['POST', '/personas', { nombre: 'Uno más', correo: 'z@nora.example', papel: 'responsable' }],
      ['PUT', `/personas/${id}`, { papel: 'responsable' }],
      ['PUT', '/dominio', { activo: false }],
    ] as const)
      assert.equal((await luis(metodo, ruta, cuerpo)).estado, 403, `${metodo} ${ruta}`);

    // Propone. Repetir el envío no la duplica y los responsables reciben un aviso, no uno por idea.
    await z.llegan();
    const primera = nueva();
    const idea = (await luis('POST', '/ideas', primera)).cuerpo as Idea;
    assert.equal(((await luis('POST', '/ideas', primera)).cuerpo as Idea).id, idea.id);
    const leida = await luis('GET', `/ideas/${idea.id}`);
    assert.equal((leida.cuerpo as Idea).id, idea.id);
    for (const ajeno of [otra, proveedor]) assert.equal((await ajeno('GET', `/ideas/${idea.id}`)).estado, 404);
    assert.deepEqual([idea.estado, idea.autor.nombre, idea.origen], ['recibida', 'Luis Gil Mora', 'zona']);
    const secreta = (await ana('POST', '/ideas', nueva({ titulo: 'Solo de Ana' }))).cuerpo as Idea;
    await luis('POST', '/ideas', nueva({ titulo: 'Avisos que se olvidan' }));
    assert.deepEqual(await z.llegan(), ['ana@nora.example: Hay ideas nuevas de tu equipo']);
    assert.equal((await luis('POST', '/ideas', { ...primera, descripcion: 'corta' })).estado, 400);
    assert.equal((await z.pide('GET', '/zona/ideas')).estado, 401);
    assert.equal((await proveedor('GET', '/ideas')).estado, 404);

    // Cada uno ve lo que le toca, y lo ajeno ni existe.
    const titulos = async (quien: typeof luis) =>
      ((await quien('GET', '/ideas')).cuerpo.ideas as Idea[]).map((i) => i.titulo).sort();
    assert.deepEqual(await titulos(luis), ['Avisos que se olvidan', TEXTO.titulo]);
    assert.deepEqual(await titulos(ana), ['Avisos que se olvidan', TEXTO.titulo, 'Solo de Ana']);
    assert.deepEqual(await titulos(otra), []);
    const decide = (quien: typeof luis, i: Pick<Idea, 'id' | 'version'>, accion: object) =>
      quien('POST', `/ideas/${i.id}/acciones`, { version: i.version, accion });
    assert.equal((await decide(otra, idea, { tipo: 'aceptar' })).estado, 404);
    assert.equal((await decide(luis, secreta, { tipo: 'mejorar', ...TEXTO })).estado, 404);
    for (const accion of [
      { tipo: 'aceptar' },
      buscar(),
      { tipo: 'interna', nota: '' },
      { tipo: 'descartar', motivo: 'No' },
    ])
      assert.equal((await decide(luis, idea, accion)).estado, 409, accion.tipo);
    // Proponer con «aceptar» tampoco se salta la revisión, y no deja nada a medias.
    assert.equal((await luis('POST', '/ideas', nueva({ titulo: 'Atajo', aceptar: true }))).estado, 409);
    assert.equal((await titulos(luis)).length, 2);

    // Un responsable la mejora, la acepta y decide buscar fuera. Solo entonces le llega a Landu, a su nombre.
    const texto = { titulo: 'Partes sin papel', descripcion: TEXTO.descripcion, alcance: 'Usamos Excel.' };
    assert.deepEqual(((await z.landu('')) as PlataformaPanel).entrantes, []);
    const mejor = (await decide(ana, idea, { tipo: 'mejorar', ...texto })).cuerpo as Idea;
    assert.equal((await decide(ana, idea, { tipo: 'aceptar' })).estado, 409, 'miraba la versión anterior');
    assert.equal((await decide(ana, mejor, buscar())).estado, 409, 'sin aceptar no se busca');
    const aceptada = (await decide(ana, mejor, { tipo: 'aceptar' })).cuerpo as Idea;
    assert.deepEqual(((await z.landu('')) as PlataformaPanel).entrantes, []);
    assert.deepEqual(await z.llegan(), ['luis.gil@nora.example: Han aceptado tu idea']);
    const juntas = await Promise.all([decide(ana, aceptada, buscar()), decide(ana, aceptada, buscar())]);
    assert.deepEqual(juntas.map((r) => r.estado).sort(), [200, 409]);
    const { entrantes } = (await z.landu('')) as PlataformaPanel;
    assert.deepEqual(
      entrantes.map((e) => [e.clienteId, e.nombre, e.email, e.titulo, e.alcance, e.provincia]),
      [[nora, 'Ana Real', 'ana@nora.example', 'Partes sin papel', 'Usamos Excel.', 'Bizkaia']],
    );
    assert.deepEqual(await z.llegan(), ['luis.gil@nora.example: Vuestra empresa busca quien resuelva tu idea']);
    // Al preparar la ficha, quien la propuso sabe en qué reto se ha convertido, pero no puede abrirlo.
    const ficha = { ...texto, sector: '', zona: '', presupuesto: '' };
    await z.landu('/retos', {
      entranteId: entrantes[0]!.id,
      clienteId: nora,
      clienteNuevo: '',
      ficha,
      paraTodos: true,
      proponerAntes: '2098-12-01',
    });
    const conReto = ((await luis('GET', '/ideas')).cuerpo.ideas as Idea[]).find((i) => i.id === idea.id)!;
    assert.equal(conReto.reto!.estado, 'borrador');
    assert.equal((await luis('GET', `/retos/${conReto.reto!.id}`)).estado, 403);
    // Los avisos del reto son para los responsables.
    assert.deepEqual(await z.llegan(), ['ana@nora.example: Tu reto está listo para que lo revises']);

    // A quien la propuso le llega en qué acaba, sin nada más del reto. Puede dejar de recibirlo.
    const actuaReto = (accion: object) => z.landu(`/retos/${conReto.reto!.id}/acciones`, accion) as Promise<unknown>;
    await ana('POST', `/retos/${conReto.reto!.id}/acciones`, { tipo: 'publicar', version: 0 });
    await z.llegan();
    await actuaReto({ tipo: 'cerrar', motivo: 'Nadie encaja' });
    assert.deepEqual(await z.llegan(), [
      'ana@nora.example: El reto se ha cerrado',
      'luis.gil@nora.example: La búsqueda para tu idea se ha cerrado',
    ]);
    // También si después hay proyecto y se cancela o se termina.
    const entregas = [{ titulo: 'Única', importeCent: 100_000, vence: '2099-01-15', criterios: ['Funciona'] }];
    const conProyecto = async () => {
      const alta = { titulo: 'Partes', resumen: '', condiciones: '', clienteId: nora, proveedorId: uno, entregas };
      await z.landu('/proyectos', alta);
      const { rows } = await z.db.pool.query<{ id: string }>(
        'SELECT id FROM proyectos ORDER BY creado_at DESC LIMIT 1',
      );
      const id = rows[0]!.id;
      await z.db.pool.query('UPDATE retos SET proyecto_id = $2 WHERE id = $1', [conReto.reto!.id, id]);
      const hace = async (quien: typeof ana, accion: object) => {
        const { proyecto } = (await quien('GET', `/proyectos/${id}`)).cuerpo as ProyectoZona;
        const r = await quien('POST', `/proyectos/${id}/acciones`, { version: proyecto.version, accion });
        assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      };
      await hace(ana, { tipo: 'aceptar_acuerdo' });
      await hace(proveedor, { tipo: 'aceptar_acuerdo' });
      await z.llegan();
      const deLuis = async () => (await z.llegan()).filter((c) => c.startsWith('luis'));
      return { id, hace, deLuis };
    };
    const p1 = await conProyecto();
    await p1.hace(ana, { tipo: 'cancelar', motivo: 'Ya no hace falta' });
    assert.deepEqual(await p1.deLuis(), []);
    await p1.hace(proveedor, { tipo: 'contestar_cancelacion', acepta: true });
    assert.deepEqual(await p1.deLuis(), ['luis.gil@nora.example: El proyecto de tu idea se ha cancelado']);

    const suyos = async () => ((await luis('GET', '/inicio')).cuerpo as InicioZona).avisos;
    assert.deepEqual(await suyos(), { mensajes: true, ideas: true });
    assert.equal((await luis('PUT', '/ajustes', { avisos: { ideas: false } })).estado, 204);
    assert.deepEqual(await suyos(), { mensajes: true, ideas: false });
    const p2 = await conProyecto();
    await p2.hace(ana, { tipo: 'cancelar', motivo: 'Ya no hace falta' });
    await p2.hace(proveedor, { tipo: 'contestar_cancelacion', acepta: true });
    assert.deepEqual(await p2.deLuis(), [], 'ya no quiere saberlo');

    // Otra se resuelve en casa y queda registrado cómo acabó.
    const casa = ((await ana('GET', '/ideas')).cuerpo.ideas as Idea[]).find((i) => i.titulo.startsWith('Avisos'))!;
    const paraCasa = (await decide(ana, casa, { tipo: 'aceptar' })).cuerpo as Idea;
    const interna = (await decide(ana, paraCasa, { tipo: 'interna', nota: 'Lo lleva Informática' })).cuerpo as Idea;
    const resuelta = (await decide(ana, interna, { tipo: 'resolver', nota: 'Calendario común' })).cuerpo as Idea;
    assert.deepEqual(
      [resuelta.estado, ...resuelta.pasos.map((p) => `${p.que}: ${p.nota} (${p.persona})`)],
      [
        'resuelta',
        'aceptada:  (Ana Real)',
        'interna: Lo lleva Informática (Ana Real)',
        'resuelta: Calendario común (Ana Real)',
      ],
    );
    assert.equal(((await z.landu('')) as PlataformaPanel).entrantes.length, 0);

    // Un tope por persona y día, también con varias a la vez.
    await z.db.pool.query(
      `INSERT INTO ideas (empresa_id, envio_id, autor_id, autor, titulo, descripcion, alcance, origen)
       SELECT empresa_id, gen_random_uuid(), autor_id, autor, titulo, descripcion, '', 'zona' FROM ideas, generate_series(1, 17)
       WHERE id = $1`,
      [idea.id],
    );
    const muchas = await Promise.all([luis('POST', '/ideas', nueva()), luis('POST', '/ideas', nueva())]);
    assert.deepEqual(muchas.map((r) => r.estado).sort(), [201, 409]);

    // Personas: invitar, cambiar de papel y quitar. Nadie se quita a sí mismo.
    assert.equal(
      (await ana('POST', '/personas', { nombre: 'Luis', correo: 'luis.gil@nora.example', papel: 'equipo' })).estado,
      409,
    );
    const { personas } = (
      await ana('POST', '/personas', { nombre: 'Jon Paz', correo: 'jon@ext.example', papel: 'equipo' })
    ).cuerpo as PersonasZona;
    assert.deepEqual(
      personas.map((p) => [p.correo, p.papel, p.tu]),
      [
        ['ana@nora.example', 'responsable', true],
        ['jon@ext.example', 'equipo', false],
        ['luis.gil@nora.example', 'equipo', false],
      ],
    );
    const de = (correo: string) => personas.find((p) => p.correo === correo)!.id;
    assert.equal((await ana('PUT', `/personas/${de('ana@nora.example')}`, { papel: null })).estado, 409);
    assert.equal((await otra('PUT', `/personas/${de('jon@ext.example')}`, { papel: null })).estado, 404);
    assert.equal((await ana('PUT', `/personas/${de('luis.gil@nora.example')}`, { papel: 'responsable' })).estado, 200);
    assert.equal((await luis('GET', '/pagos')).estado, 200, 'el papel nuevo vale desde ya');
    // Al quitarle el acceso se cierra su sesión y el dominio no se lo devuelve. Sus ideas siguen.
    assert.equal((await ana('PUT', `/personas/${de('luis.gil@nora.example')}`, { papel: null })).estado, 200);
    assert.equal((await luis('GET', '/ideas')).estado, 401);
    assert.equal(await z.entrar('luis.gil@nora.example'), null);
    assert.ok((await titulos(ana)).includes('Partes sin papel'));
    assert.equal(
      (await ana('POST', '/personas', { nombre: 'Luis', correo: 'luis.gil@nora.example', papel: 'equipo' })).estado,
      201,
    );
    // Invitar un correo no lo reserva ni dice si ya entra con otra empresa. Decide su dueño, al abrir el enlace.
    await z.llegan();
    const invita = (quien: typeof ana, correo: string, papel = 'equipo') =>
      quien('POST', '/personas', { nombre: 'Persona Invitada', correo, papel });
    const conEva = (await invita(ana, 'eva@gmail.com')).cuerpo as PersonasZona;
    assert.equal(conEva.personas.find((p) => p.correo === 'eva@gmail.com')!.pendiente, true);
    assert.deepEqual(await z.llegan(), [], 'Eva ya entra con la suya');
    assert.equal(((await otra('GET', '/inicio')).cuerpo as InicioZona).yo.empresa, 'Talleres Dos');
    assert.equal((await invita(ana, 'jefa@acme.example', 'responsable')).estado, 201);
    const acme = await z.empresa('Acme');
    const jefa = await z.acceso(acme, 'Sol Jefa', 'jefa@acme.example');
    assert.equal(((await jefa('GET', '/inicio')).cuerpo as InicioZona).yo.empresa, 'Acme');
    assert.equal(
      ((await (await z.entrar('jefa@acme.example'))!('GET', '/inicio')).cuerpo as InicioZona).yo.empresa,
      'Acme',
    );

    // Dos responsables que se quitan a la vez no dejan la empresa sin ninguno, y quien entró sin correo tampoco puede.
    await invita(jefa, 'dos@acme.example', 'responsable');
    const segundo = (await z.entrar('dos@acme.example'))!;
    const gente = ((await jefa('GET', '/personas')).cuerpo as PersonasZona).personas;
    const suId = (correo: string) => gente.find((p) => p.correo === correo)!.id;
    const cruce = await Promise.all([
      jefa('PUT', `/personas/${suId('dos@acme.example')}`, { papel: 'equipo' }),
      segundo('PUT', `/personas/${suId('jefa@acme.example')}`, { papel: 'equipo' }),
    ]);
    assert.deepEqual(cruce.map((r) => r.estado).sort(), [200, 403]);
    const queda = cruce[0]!.estado === 200 ? 'jefa@acme.example' : 'dos@acme.example';
    const anonima = await z.acceso(acme, 'Sin Correo');
    assert.equal((await anonima('PUT', `/personas/${suId(queda)}`, { papel: null })).estado, 409);

    // Al quitar a alguien se borran también los avisos que esperaban para salir.
    const jon = ((await ana('GET', '/personas')).cuerpo as PersonasZona).personas.find((p) =>
      p.correo.startsWith('jon'),
    )!;
    await z.db.pool.query(
      "INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta, probar_at) VALUES ($1, FALSE, 'x', 'x', '', now() + interval '1 hour')",
      [jon.id],
    );
    await ana('PUT', `/personas/${jon.id}`, { papel: null });
    const esperan = await z.db.pool.query('SELECT 1 FROM avisos WHERE persona_id = $1 AND enviado_at IS NULL', [
      jon.id,
    ]);
    assert.equal(esperan.rowCount, 0);

    // Se guarda en Ideas, la respuesta se pierde y se vuelve a enviar corregida y aceptada: vale lo último.
    const perdida = nueva({ titulo: 'Se corta la red' });
    await ana('POST', '/ideas', perdida);
    const final = await ana('POST', '/ideas', { ...perdida, alcance: 'Con datos', aceptar: true });
    assert.deepEqual([final.cuerpo.estado, final.cuerpo.alcance], ['aceptada', 'Con datos']);
    assert.equal(
      (await ana('POST', '/ideas', { ...perdida, alcance: 'Con datos', aceptar: true })).cuerpo.id,
      final.cuerpo.id,
    );
    assert.equal((await ana('POST', '/ideas', { ...perdida, alcance: 'Otra cosa' })).estado, 409);
    assert.equal((await decide(ana, final.cuerpo as Idea, buscar())).estado, 200);
    const pendiente = ((await z.landu('')) as PlataformaPanel).entrantes;
    assert.deepEqual(
      pendiente.map((e) => e.titulo),
      ['Se corta la red'],
    );
    // Landu no la lleva adelante: se ve, y la empresa vuelve a decidir.
    await z.db.pool.query('UPDATE retos_entrantes SET archivado_at = now() WHERE id = $1', [pendiente[0]!.id]);
    const archivada = (await ana('GET', `/ideas/${final.cuerpo.id}`)).cuerpo as Idea;
    assert.equal(archivada.archivada, true);
    const reabierta = (await decide(ana, archivada, { tipo: 'reabrir' })).cuerpo as Idea;
    assert.deepEqual([reabierta.estado, reabierta.archivada], ['aceptada', false]);
    assert.equal(((await decide(ana, reabierta, buscar())).cuerpo as Idea).estado, 'enviada');

    const vuelve = (await z.entrar('luis.gil@nora.example'))!;
    assert.equal((await vuelve('GET', '/pagos')).estado, 403);
  } finally {
    await z.cerrar();
  }
});

test('a quien tuvo la idea se le cuenta en qué acaba el reto', () => {
  const pasa = (de: EstadoReto, a: EstadoReto) => novedadDeIdea({ estado: de } as RetoZona, { estado: a } as RetoZona);
  assert.equal(pasa('borrador', 'abierto'), null, 'ya lo sabía');
  assert.equal(pasa('abierto', 'abierto'), null);
  assert.match(pasa('abierto', 'elegido')!, /Ya hay quien/);
  assert.match(pasa('elegido', 'abierto')!, /Se vuelve a buscar/);
  assert.match(pasa('abierto', 'cerrado')!, /se ha cerrado/);
});
