import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actuarReto,
  acuerdoDe,
  pistas,
  seIdentifica,
  presentada,
  primerAnoCent,
  reabrir,
  ReglaError,
  resumirReto,
  tareasReto,
  vistaCliente,
  vistaProveedor,
  type AccionReto,
  type AccionRetoLandu,
  type Propuesta,
  type Quien,
  type RetoZona,
  CUALQUIERA,
  type PerfilProveedor,
} from '../src/index.js';

let contador = 0;
const id = () => `id-${(contador += 1)}`;
const CLIENTE: Quien = { parte: 'cliente', empresa: { id: 'c1', nombre: 'Conservas Ñora, S.L.' } };
const UNO: Quien = { parte: 'proveedor', empresa: { id: 'p1', nombre: 'Equipo Uno SL' }, perfil: null };
const DOS: Quien = { parte: 'proveedor', empresa: { id: 'p2', nombre: 'Equipo Dos' }, perfil: null };
const TRES: Quien = { parte: 'proveedor', empresa: { id: 'p3', nombre: 'Equipo Tres' }, perfil: null };
const LANDU: Quien = { parte: 'landu' };
const FICHA = {
  titulo: 'Leer pedidos',
  descripcion: 'Se copian a mano 40 pedidos al día.',
  alcance: 'Llegan por correo en PDF.',
  sector: 'Alimentación',
  zona: 'Norte',
  presupuesto: 'Entre 15.000 y 40.000 €',
  requisitos: '',
  persona: null,
};

const nuevo = (cambios: Partial<RetoZona> = {}): RetoZona => ({
  ...FICHA,
  id: id(),
  version: 0,
  cliente: { id: 'c1', nombre: 'Conservas Ñora, S.L.' },
  creadoAt: '2027-01-11T09:00:00.000Z',
  estado: 'borrador',
  paraTodos: true,
  criterios: CUALQUIERA,
  proponerAntes: '2027-01-20',
  candidaturas: [],
  mensajes: [],
  elegidaId: null,
  proyectoId: null,
  motivoCierre: null,
  ...cambios,
});
const propuesta = (cambios: Partial<Propuesta> = {}): Propuesta => ({
  solucion: 'Un lector que aprende de cada pedido',
  parecido: 'Lo hicimos en una distribuidora',
  condiciones: 'Soporte de lunes a viernes',
  cuotaMesCent: 10_000,
  entregas: [
    { titulo: 'Prueba', importeCent: 600_000, vence: '2027-02-10', criterios: ['Lee el 90 %'] },
    { titulo: 'En marcha', importeCent: 900_000, vence: '2027-03-10', criterios: ['Funciona'] },
  ],
  ...cambios,
});
function guion(r = nuevo()) {
  const g = {
    r,
    ahora: new Date('2027-01-12T10:00:00Z'),
    en(fecha: string) {
      g.ahora = new Date(fecha);
      return g;
    },
    hace(quien: Quien, accion: AccionReto | AccionRetoLandu) {
      g.r = actuarReto(g.r, quien, accion, { persona: 'Ana Real', ahora: g.ahora, nuevoId: id });
      return g;
    },
    no(quien: Quien, accion: AccionReto | AccionRetoLandu, motivo: RegExp) {
      const antes = JSON.stringify(g.r);
      assert.throws(
        () => g.hace(quien, accion),
        (e: unknown) => e instanceof ReglaError && motivo.test(e.message),
      );
      assert.equal(JSON.stringify(g.r), antes);
      return g;
    },
    propone: (quien: Quien, cambios: Partial<Propuesta> = {}) =>
      g.hace(quien, { tipo: 'proponer', propuesta: propuesta(cambios) }),
    evalua(resultado: 'presentada' | 'devuelta' | 'descartada', motivo = 'x') {
      const c = g.r.candidaturas.find((x) => x.propuestas.length && !x.propuestas.at(-1)!.evaluacion)!;
      g.hace(LANDU, { tipo: 'evaluar', candidaturaId: c.id, vuelta: c.propuestas.length, resultado, motivo });
      return c.id;
    },
    ve: (q: Quien) => (q.parte === 'proveedor' ? vistaProveedor(g.r, q.empresa.id, q.perfil) : vistaCliente(g.r)),
  };
  return g;
}
const abierto = () => guion().hace(CLIENTE, { tipo: 'publicar', version: 0 });

test('las pistas: correos, webs, teléfonos y nombres, sin confundirlos con cifras', () => {
  assert.deepEqual(pistas('Escríbeme a ana@prueba.com'), ['correo', 'web']);
  assert.deepEqual(pistas('ana arroba prueba'), ['correo']);
  assert.deepEqual(pistas('Llama al 600 12 34 56'), ['telefono']);
  assert.deepEqual(pistas('+34 943-123-456'), ['telefono']);
  assert.deepEqual(pistas('Mira equipouno.io'), ['web']);
  assert.deepEqual(pistas('En CONSERVAS nora usamos Excel', ['Conservas Ñora, S.L.']), ['nombre']);
  const limpio = 'Son 1.200.000 pedidos y 9.000.000 de filas. El 15/02/2027, 40.000 €. Usamos Excel. Va bien';
  assert.deepEqual(pistas(limpio, ['Conservas Ñora, S.L.', 'SA']), []);
});

test('Landu prepara la ficha sin delatar al cliente, y publica el cliente', () => {
  const g = guion();
  assert.equal(g.ve(UNO), null, 'un borrador no le llega a nadie');
  const ficha = { ...FICHA, descripcion: 'En Conservas Ñora copiamos a mano' };
  g.no(LANDU, { tipo: 'editar', version: 0, criterios: CUALQUIERA, ficha, paraTodos: true }, /nombre de la empresa/);
  g.no(UNO, { tipo: 'proponer', propuesta: propuesta() }, /no te ha llegado/);
  g.no(LANDU, { tipo: 'publicar', version: 0 }, /ya está publicado/);
  g.hace(LANDU, {
    tipo: 'editar',
    version: 0,
    criterios: CUALQUIERA,
    ficha: { ...FICHA, zona: 'Cantábrico' },
    paraTodos: false,
  });
  g.hace(LANDU, { tipo: 'invitar', proveedor: { id: 'p1', nombre: 'Equipo Uno SL' } });
  g.no(LANDU, { tipo: 'invitar', proveedor: { id: 'p1', nombre: 'Equipo Uno SL' } }, /ya está invitado/);
  assert.deepEqual(
    tareasReto(g.r, g.ahora).map((t) => t.que),
    ['publicar'],
  );
  g.no(CLIENTE, { tipo: 'publicar', version: 0 }, /Ha cambiado/);
  g.hace(CLIENTE, { tipo: 'publicar', version: g.r.version });
  assert.equal(g.ve(DOS), null, 'solo para invitados');
  g.no(DOS, { tipo: 'proponer', propuesta: propuesta() }, /no te ha llegado/);
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'invitado');
  assert.deepEqual(
    tareasReto(g.r, g.ahora).map((t) => [t.que, t.empresaId]),
    [['proponer', 'p1']],
  );
  g.no(
    LANDU,
    { tipo: 'editar', version: 0, criterios: CUALQUIERA, ficha: FICHA, paraTodos: true },
    /ya está publicado/,
  );
  g.no(LANDU, { tipo: 'plazo', proponerAntes: '2027-01-15' }, /no recortar/);
  g.no(LANDU, { tipo: 'plazo', proponerAntes: '2027-01-02' }, /ya ha pasado/);
});

test('nada de lo que sale del servicio dice quién es quién hasta que se elige', () => {
  const g = abierto().propone(UNO).propone(DOS, { cuotaMesCent: 0 });
  const id1 = g.evalua('presentada');
  g.evalua('presentada');
  g.hace(UNO, { tipo: 'mensaje', candidaturaId: null, texto: '¿Qué programa usáis?' });

  const paraUno = JSON.stringify(g.ve(UNO));
  for (const secreto of ['Ñora', 'c1', 'Dos', 'p2']) assert.equal(paraUno.includes(secreto), false, secreto);
  assert.deepEqual(g.ve(TRES)!.candidaturas, []);
  assert.equal(JSON.stringify(g.ve(TRES)).includes('Equipo'), false);
  const paraCliente = JSON.stringify(g.ve(CLIENTE));
  for (const secreto of ['Equipo', 'p1', 'Ana Real', '¿Qué programa']) {
    assert.equal(paraCliente.includes(secreto), false, secreto);
  }

  // La pregunta llega cuando Landu la pasa, y sin el nombre de quien la escribe.
  g.no(CLIENTE, { tipo: 'pasar', mensajeId: g.r.mensajes[0]!.id, pasa: true }, /ya está revisado/);
  g.hace(LANDU, { tipo: 'pasar', mensajeId: g.r.mensajes[0]!.id, pasa: true });
  g.no(LANDU, { tipo: 'pasar', mensajeId: g.r.mensajes[0]!.id, pasa: false }, /ya está revisado/);
  assert.equal(g.ve(CLIENTE)!.mensajes[0]!.persona, 'Proveedor');
  g.no(CLIENTE, { tipo: 'mensaje', candidaturaId: id1, texto: 'Somos Conservas Ñora' }, /nombre de la empresa/);
  g.hace(CLIENTE, { tipo: 'mensaje', candidaturaId: id1, texto: 'Excel' });
  assert.equal(g.ve(UNO)!.mensajes.length, 1);
  g.hace(LANDU, { tipo: 'pasar', mensajeId: g.r.mensajes[1]!.id, pasa: false });
  assert.equal(g.ve(UNO)!.mensajes.length, 1, 'lo retenido no llega');
  assert.equal(g.ve(CLIENTE)!.mensajes.length, 2, 'quien lo escribió sí lo ve');

  g.hace(CLIENTE, { tipo: 'elegir', candidaturaId: id1, vuelta: 1 });
  assert.equal(g.ve(UNO)!.cliente.nombre, 'Conservas Ñora, S.L.');
  assert.equal(g.ve(CLIENTE)!.candidaturas[0]!.proveedor.nombre, 'Equipo Uno SL');
  assert.match(g.ve(CLIENTE)!.candidaturas[1]!.proveedor.nombre, /^Proveedor B$/);
  const paraDos = g.ve(DOS)!;
  assert.deepEqual([paraDos.elegidaId, paraDos.cliente.nombre], [null, 'Cliente confidencial']);
  assert.equal(resumirReto(paraDos, 'proveedor', g.ahora).situacion, 'no_elegido');
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'elegido');
  assert.equal(g.ve(TRES), null, 'ya no está disponible');
});

test('el proveedor puede decir quién es, y Landu lo ve antes de pasarlo al cliente', () => {
  const g = abierto();
  const firmada = propuesta({ solucion: 'En Equipo Uno lo hacemos', parecido: 'Ver equipo.com o ana@equipo.com' });
  assert.deepEqual(seIdentifica(firmada, 'Equipo Uno SL'), ['correo', 'web', 'nombre']);
  assert.deepEqual(seIdentifica(propuesta(), 'Equipo Uno SL'), []);
  g.hace(UNO, { tipo: 'proponer', propuesta: firmada });
  g.hace(UNO, { tipo: 'mensaje', candidaturaId: null, texto: 'Soy Ana, de Equipo Uno: 600 12 34 56' });
  assert.deepEqual(g.ve(CLIENTE)!.candidaturas, []);
  assert.deepEqual(g.ve(CLIENTE)!.mensajes, []);
  g.evalua('presentada');
  assert.match(JSON.stringify(g.ve(CLIENTE)), /En Equipo Uno lo hacemos/);
  // El reto sigue sin decir de quién es.
  assert.equal(g.ve(UNO)!.cliente.nombre, 'Cliente confidencial');
});

test('Landu evalúa antes de que el cliente vea la propuesta', () => {
  const g = abierto();
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'disponible');
  g.no(UNO, { tipo: 'proponer', propuesta: propuesta({ entregas: [] }) }, /al menos una/);
  const [a, b] = propuesta().entregas as [Propuesta['entregas'][0], Propuesta['entregas'][0]];
  g.no(UNO, { tipo: 'proponer', propuesta: propuesta({ entregas: [b, a] }) }, /orden de fecha/);
  g.no(UNO, { tipo: 'proponer', propuesta: propuesta({ entregas: [{ ...a, vence: '2027-01-12' }] }) }, /posterior/);
  const gratis = propuesta({ cuotaMesCent: 0, entregas: [{ ...a, importeCent: 0 }] });
  g.no(UNO, { tipo: 'proponer', propuesta: gratis }, /precio/);

  g.propone(UNO);
  assert.deepEqual(g.ve(CLIENTE)!.candidaturas, []);
  assert.equal(resumirReto(g.ve(CLIENTE)!, 'cliente', g.ahora).situacion, 'esperando');
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'en_evaluacion');
  const c = g.r.candidaturas[0]!.id;
  const evaluar = { tipo: 'evaluar', candidaturaId: c, vuelta: 1, resultado: 'devuelta' } as const;
  g.no(UNO, { ...evaluar, motivo: 'x' }, /no se evalúan/);
  g.no(LANDU, { ...evaluar, motivo: '' }, /motivo/);
  g.no(CLIENTE, { tipo: 'elegir', candidaturaId: c, vuelta: 1 }, /no está disponible/);
  g.evalua('devuelta', 'Falta el soporte');
  g.no(LANDU, { ...evaluar, motivo: 'x' }, /por evaluar/);
  // Devuelta, se puede corregir aunque el plazo haya terminado; una nueva ya no.
  g.en('2027-01-25T10:00:00Z').no(DOS, { tipo: 'proponer', propuesta: propuesta() }, /no admite/);
  assert.equal(tareasReto(g.r, g.ahora).at(-1)!.que, 'corregir_propuesta');
  g.propone(UNO).evalua('presentada');
  g.no(CLIENTE, { tipo: 'elegir', candidaturaId: c, vuelta: 1 }, /Ha cambiado/);
  assert.equal(presentada(g.r.candidaturas[0]!)!.vuelta, 2);
  assert.deepEqual(
    tareasReto(g.r, g.ahora).map((t) => t.que),
    ['comparar'],
  );
  assert.equal(primerAnoCent(propuesta()), 1_620_000);

  g.hace(LANDU, { tipo: 'plazo', proponerAntes: '2027-02-01' }).propone(DOS).evalua('descartada');
  g.no(DOS, { tipo: 'proponer', propuesta: propuesta() }, /descartada/);
  assert.equal(resumirReto(g.ve(DOS)!, 'proveedor', g.ahora).situacion, 'descartada');
  assert.equal(g.ve(CLIENTE)!.candidaturas.length, 1);

  g.hace(UNO, { tipo: 'rechazar', motivo: 'Sin equipo libre' });
  assert.equal(presentada(g.r.candidaturas[0]!), null, 'quien se retira ya no se puede elegir');
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'rechazado');
  // Si vuelve con otra versión, la que retiró no revive mientras Landu evalúa la nueva.
  g.propone(UNO, { cuotaMesCent: 0 });
  assert.equal(presentada(g.r.candidaturas[0]!), null);
  g.no(CLIENTE, { tipo: 'elegir', candidaturaId: c, vuelta: 2 }, /no está disponible/);
  g.evalua('presentada');
  assert.equal(presentada(g.r.candidaturas[0]!)!.vuelta, 3);
  assert.equal(g.ve(CLIENTE)!.candidaturas[0]!.retiradas, 0, 'el cliente no sabe que se retiró');
});

test('de la propuesta elegida sale el acuerdo, y si no se acepta se puede elegir otra', () => {
  const g = abierto().propone(UNO);
  const c = g.evalua('presentada');
  g.en('2027-02-20T10:00:00Z').no(CLIENTE, { tipo: 'elegir', candidaturaId: c, vuelta: 1 }, /fechas/);
  g.en('2027-01-15T10:00:00Z').hace(CLIENTE, { tipo: 'elegir', candidaturaId: c, vuelta: 1 });
  const acuerdo = acuerdoDe(g.r);
  assert.equal(acuerdo.entregas.length, 2);
  assert.match(acuerdo.condiciones, /Cuota de 100,00\s€ al mes/);
  g.no(CLIENTE, { tipo: 'cerrar', motivo: 'x' }, /ya está cerrado/);
  g.r = reabrir(g.r);
  assert.deepEqual([g.r.estado, g.r.elegidaId], ['abierto', null]);
  g.hace(CLIENTE, { tipo: 'cerrar', motivo: 'Ya no hace falta' });
  g.no(CLIENTE, { tipo: 'mensaje', candidaturaId: null, texto: 'x' }, /no admite mensajes/);
  assert.equal(g.ve(UNO)!.motivoCierre, null);
  assert.equal(resumirReto(g.ve(UNO)!, 'proveedor', g.ahora).situacion, 'cerrado');
  assert.deepEqual(tareasReto(g.r, g.ahora), []);
  const vacio = abierto().en('2027-02-01T10:00:00Z');
  assert.equal(tareasReto(vacio.r, vacio.ahora)[0]!.que, 'ampliar');
  // Solo por invitación y sin invitados: si Landu no lo sabe, no le llega a nadie.
  const { r: solo } = abierto();
  assert.deepEqual(
    tareasReto({ ...solo, paraTodos: false }, g.ahora).map((t) => [t.para, t.que]),
    [['landu', 'invitar']],
  );
});

test('solo llega a quien encaja en lo que busca el cliente, salvo que esté invitado', () => {
  const perfil: PerfilProveedor = {
    ofrece: 'software',
    tipo: 'empresa',
    provincia: 'Bizkaia',
    trabajo: 'ambos',
    anos: 10,
    habilidades: [],
    casos: [],
  };
  const cerca: Quien = { ...(UNO as Extract<Quien, { parte: 'proveedor' }>), perfil };
  const lejos: Quien = {
    ...(DOS as Extract<Quien, { parte: 'proveedor' }>),
    perfil: { ...perfil, provincia: 'Cádiz' },
  };
  const g = guion();
  const criterios = { ...CUALQUIERA, ambito: 'zona' as const, provincias: ['Bizkaia', 'Bizkaia'] };
  g.no(CLIENTE, { tipo: 'configurar', criterios: { ...criterios, provincias: [] }, paraTodos: true }, /provincia/);
  g.no(cerca, { tipo: 'configurar', criterios: CUALQUIERA, paraTodos: true }, /ya no se puede/);
  g.hace(CLIENTE, { tipo: 'configurar', criterios, paraTodos: true });
  assert.deepEqual(g.r.criterios.provincias, ['Bizkaia']);
  g.hace(CLIENTE, { tipo: 'publicar', version: g.r.version });
  assert.deepEqual(g.ve(cerca)!.criterios.provincias, [], 'la provincia diría dónde está el cliente');
  for (const q of [lejos, DOS, TRES]) {
    assert.equal(g.ve(q), null);
    g.no(q, { tipo: 'proponer', propuesta: propuesta() }, /no te ha llegado/);
  }
  g.hace(LANDU, { tipo: 'invitar', proveedor: { id: 'p2', nombre: 'Equipo Dos' } });
  assert.ok(g.ve(lejos));
  g.hace(lejos, { tipo: 'proponer', propuesta: propuesta() });
  // Quien ya está dentro sigue, aunque después cambie lo que se busca.
  g.hace(cerca, { tipo: 'mensaje', candidaturaId: null, texto: '¿Cuántos pedidos?' });
  g.hace(CLIENTE, { tipo: 'configurar', criterios: { ...CUALQUIERA, tipo: 'freelance' }, paraTodos: true });
  assert.ok(g.ve(cerca));
});
