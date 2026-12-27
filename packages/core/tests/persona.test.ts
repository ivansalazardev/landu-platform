import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acuerdoDe,
  actuarReto,
  afinidad,
  CUALQUIERA,
  porAfinidad,
  ReglaError,
  revisarCriterios,
  seIdentifica,
  vistaCliente,
  vistaProveedor,
  type Caso,
  type PedidoPersona,
  type PerfilProveedor,
  type Quien,
  type RetoZona,
} from '../src/index.js';

const persona: PedidoPersona = {
  habilidades: ['Power BI', 'SQL', 'C++'],
  dedicacion: 'Dos días a la semana',
  caso: '',
  preguntas: ['¿Qué harías primero?', '¿Qué puede fallar?'],
};
const pedidos: Caso = {
  problema: 'Copiaban pedidos de correos a una hoja',
  solucion: 'Un lector con Python que los pasa al ERP',
};
const riego: Caso = { problema: 'Regaban a ojo', solucion: 'Sensores de humedad y avisos al móvil' };
const perfil: PerfilProveedor = {
  ofrece: 'software',
  tipo: 'freelance',
  provincia: 'Bizkaia',
  trabajo: 'ambos',
  anos: 9,
  habilidades: ['PostgreSQL', 'power  bi'],
  casos: [riego, pedidos],
};
const reto: RetoZona = {
  titulo: 'Leer el pedido solo',
  descripcion: 'Cada día se copian a mano 40 pedidos que llegan por correo.',
  alcance: '',
  sector: '',
  zona: '',
  presupuesto: '',
  requisitos: '',
  persona,
  id: 'r',
  version: 1,
  cliente: { id: 'c', nombre: 'Conservas Ñora' },
  creadoAt: '2027-01-11T09:00:00.000Z',
  estado: 'abierto',
  paraTodos: true,
  criterios: revisarCriterios({ ...CUALQUIERA, solucion: 'proyecto', tipo: 'empresa' }, persona),
  proponerAntes: '2027-01-20',
  candidaturas: [],
  mensajes: [],
  elegidaId: null,
  proyectoId: null,
  motivoCierre: null,
};
const freelance = { parte: 'proveedor' as const, empresa: { id: 'p', nombre: 'Marta Prueba' }, perfil };
const ctx = { persona: 'Marta', ahora: new Date('2027-01-12T10:00:00Z'), nuevoId: () => 'k' };
const propuesta = {
  solucion: 'Un lector de correos',
  parecido: '',
  condiciones: '',
  cuotaMesCent: 0,
  entregas: [{ titulo: 'Prueba', importeCent: 100_000, vence: '2027-02-01', criterios: ['Lee 9 de cada 10'] }],
};
const no = (quien: Quien, r: RetoZona, accion: Parameters<typeof actuarReto>[2], motivo: RegExp) =>
  assert.throws(
    () => actuarReto(r, quien, accion, ctx),
    (e: Error) => e instanceof ReglaError && motivo.test(e.message),
  );

test('la afinidad encuentra lo parecido y no confunde palabras a medias', () => {
  const a = afinidad(reto, perfil);
  assert.deepEqual(a.habilidades, ['Power BI'], '«SQL» no es «PostgreSQL», ni «C++» cualquier cosa');
  assert.deepEqual(a.casos, [pedidos]);
  // Lo que cuenta en un caso también vale.
  assert.deepEqual(
    afinidad(reto, { habilidades: [], casos: [{ ...riego, solucion: 'Un informe en SQL' }] }).habilidades,
    ['SQL'],
  );
  // El plural no cuenta.
  for (const [pide, sabe] of [
    ['Bases de datos', 'base de datos'],
    ['APIs', 'API'],
    ['Informes', 'informe'],
  ] as const) {
    const r = { ...reto, persona: { ...persona, habilidades: [pide] } };
    assert.deepEqual(afinidad(r, { habilidades: [sabe], casos: [] }).habilidades, [pide]);
  }
  // Con otra forma de la misma palabra también se parece.
  const pan = { ...reto, titulo: 'Previsión de hornadas', descripcion: 'Cada día tiramos pan que no se vende.' };
  const tienda = { problema: 'Una tienda tiraba pan que no vendía', solucion: 'Una previsión por día' };
  assert.deepEqual(afinidad(pan, { habilidades: [], casos: [riego, tienda] }).casos, [tienda]);
  assert.deepEqual(afinidad(reto, null), { habilidades: [], casos: [] });
  assert.deepEqual(afinidad({ ...reto, persona: null }, perfil).casos, [pedidos]);
  const lista = [afinidad(reto, null), a, afinidad(reto, { habilidades: ['sql'], casos: [] })].sort(porAfinidad);
  assert.deepEqual(
    lista.map((x) => [x.casos.length, x.habilidades.length]),
    [
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  );
});

test('si se busca a una persona, solo llega a freelance y no se propone sin hacer la prueba entera', () => {
  assert.deepEqual([reto.criterios.solucion, reto.criterios.tipo], ['cualquiera', 'freelance']);
  assert.equal(vistaProveedor(reto, 'p', { ...perfil, tipo: 'empresa' }), null);
  assert.ok(vistaProveedor(reto, 'p', perfil));
  const proponer = (...respuestas: string[]) => ({ tipo: 'proponer' as const, propuesta, respuestas });
  no(freelance, reto, { tipo: 'proponer', propuesta }, /Falta contestar/);
  no(freelance, reto, proponer('Mirar', ' '), /Falta contestar/);
  no({ ...freelance, perfil: null }, { ...reto, criterios: CUALQUIERA }, proponer('a', 'b'), /Completa tu perfil/);

  const con = actuarReto(reto, freelance, { tipo: 'repreguntar', preguntas: ['¿A?', '¿B?', '¿C?', '¿D?'] }, ctx);
  assert.equal(con.candidaturas[0]!.repreguntas!.length, 3);
  no(freelance, con, { tipo: 'repreguntar', preguntas: ['¿Otra?'] }, /ya están hechas/);
  no(freelance, con, proponer('Mirar', 'El formato'), /Falta contestar/);
  no(
    { ...freelance, perfil: null },
    { ...reto, criterios: CUALQUIERA },
    { tipo: 'repreguntar', preguntas: [] },
    /perfil/,
  );
  no(freelance, { ...reto, persona: null }, { tipo: 'repreguntar', preguntas: [] }, /ya no admite/);

  const hecho = actuarReto(con, freelance, proponer('Mirar', 'El formato', '1', '2', 'Hola a marta@ejemplo.es'), ctx);
  const enviada = hecho.candidaturas[0]!.propuestas[0]!;
  assert.deepEqual(
    enviada.candidato!.respuestas.map((x) => [x.pregunta, x.ia]),
    [
      ['¿Qué harías primero?', false],
      ['¿Qué puede fallar?', false],
      ['¿A?', true],
      ['¿B?', true],
      ['¿C?', true],
    ],
  );
  assert.ok(seIdentifica(enviada, 'Marta Prueba').includes('correo'));

  const visto = vistaCliente(
    actuarReto(
      hecho,
      { parte: 'landu' },
      { tipo: 'evaluar', candidaturaId: 'k', vuelta: 1, resultado: 'presentada', motivo: '' },
      ctx,
    ),
  );
  assert.deepEqual(visto.candidaturas[0]!.propuestas[0]!.candidato!.casos, [riego, pedidos]);
  assert.equal(visto.candidaturas[0]!.proveedor.nombre, 'Proveedor A');
  const elegido = actuarReto(
    { ...visto, candidaturas: visto.candidaturas },
    { parte: 'cliente', empresa: reto.cliente },
    { tipo: 'elegir', candidaturaId: 'k', vuelta: 1 },
    ctx,
  );
  assert.match(acuerdoDe(elegido).condiciones, /Dedicación: Dos días a la semana/);
});

test('un reto normal no lleva candidato, y lo que se pide a la persona tampoco puede delatar al cliente', () => {
  const normal = actuarReto(
    { ...reto, persona: null, criterios: CUALQUIERA },
    freelance,
    { tipo: 'proponer', propuesta },
    ctx,
  );
  assert.equal(normal.candidaturas[0]!.propuestas[0]!.candidato, null);
  const { titulo, descripcion, alcance, sector, zona, presupuesto, requisitos } = reto;
  const ficha = {
    ...{ titulo, descripcion, alcance, sector, zona, presupuesto, requisitos },
    persona: { ...persona, caso: 'En Conservas Ñora tenemos dos líneas' },
  };
  const editar = { tipo: 'editar' as const, version: 1, ficha, criterios: CUALQUIERA, paraTodos: true };
  no({ parte: 'landu' }, { ...reto, estado: 'borrador' }, editar, /nombre de la empresa/);
});
