import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  actuar,
  actuarLandu,
  bloqueada,
  calcularRelaciones,
  calcularReputacion,
  diaMadrid,
  pagosDe,
  publica,
  ReglaError,
  resumir,
  sumarDiasLaborables,
  sumarHorasLaborables,
  tareas,
  valoracionesVisibles,
  vistaDe,
  type Accion,
  type AccionLandu,
  type Autor,
  type Proyecto,
} from '../src/index.js';

const DIA = 86_400_000;
let contador = 0;
const id = () => `id-${(contador += 1)}`;

function nuevo(cambios: Partial<Proyecto> = {}): Proyecto {
  return {
    id: id(),
    version: 0,
    titulo: 'Lectura de pedidos',
    resumen: '',
    condiciones: '',
    cliente: { id: 'c1', nombre: 'Cliente Uno' },
    proveedor: { id: 'p1', nombre: 'Equipo Uno' },
    creadoAt: '2027-01-04T09:00:00.000Z',
    firmas: { cliente: null, proveedor: null },
    entregas: ['a', 'b'].map((x, i) => ({
      id: x,
      titulo: `Entrega ${x}`,
      importeCent: 100_000 * (i + 1),
      vence: i ? '2027-02-10' : '2027-01-20',
      criterios: ['uno', 'dos'],
      estado: 'pendiente' as const,
      envios: [],
    })),
    incidencias: [],
    mensajes: [],
    valoraciones: { cliente: null, proveedor: null },
    cancelacion: null,
    ...cambios,
  };
}
/** Un proyecto que avanza con un reloj propio. */
function guion(p = nuevo(), inicio = '2027-01-11T10:00:00Z') {
  const g = {
    p,
    ahora: new Date(inicio),
    en(fecha: string) {
      g.ahora = new Date(fecha);
      return g;
    },
    hace(quien: Autor, accion: Accion | AccionLandu) {
      const ctx = { persona: 'Ana', ahora: g.ahora, nuevoId: id };
      g.p =
        quien === 'landu' ? actuarLandu(g.p, accion as AccionLandu, ctx) : actuar(g.p, quien, accion as Accion, ctx);
      return g;
    },
    no(quien: Autor, accion: Accion | AccionLandu, motivo: RegExp) {
      const antes = JSON.stringify(g.p);
      assert.throws(
        () => g.hace(quien, accion),
        (e: unknown) => e instanceof ReglaError && motivo.test(e.message),
      );
      assert.equal(JSON.stringify(g.p), antes, 'un rechazo no deja el proyecto a medias');
      return g;
    },
    firmado: () => g.hace('cliente', { tipo: 'aceptar_acuerdo' }).hace('proveedor', { tipo: 'aceptar_acuerdo' }),
    entrega: (entregaId: string) =>
      g
        .hace('proveedor', { tipo: 'enviar', entregaId, evidencias: ['hecho', 'hecho'] })
        .hace('cliente', { tipo: 'aprobar', entregaId }),
    abre: (de: 'cliente' | 'proveedor' = 'cliente', entregaId: string | null = null, urgente = false) => {
      g.hace(de, { tipo: 'abrir', motivo: 'fallo', entregaId, urgente, texto: 'No funciona' });
      return g.p.incidencias.at(-1)!.id;
    },
  };
  return g;
}
const notas = {
  cliente: (n: number, comentario = '') => ({
    tipo: 'valorar' as const,
    puntos: { plazos: n, calidad: n, trato: n, respuesta: n },
    repetiria: n > 3,
    comentario,
  }),
  proveedor: (n: number) => ({
    tipo: 'valorar' as const,
    puntos: { explica: n, revisa: n, paga: n },
    repetiria: n > 3,
    comentario: '',
  }),
};

test('los plazos cuentan días y horas laborables de Madrid, también al cambiar la hora', () => {
  // Viernes a las 16:00: quedan 2 horas hoy y 2 el lunes.
  assert.equal(sumarHorasLaborables('2027-01-15T15:00:00Z', 4).toISOString(), '2027-01-18T10:00:00.000Z');
  // Sábado: empieza a contar el lunes a las 9:00.
  assert.equal(sumarHorasLaborables('2027-01-16T12:00:00Z', 4).toISOString(), '2027-01-18T12:00:00.000Z');
  assert.equal(sumarHorasLaborables('2027-01-14T23:30:00Z', 4).toISOString(), '2027-01-15T12:00:00.000Z');
  assert.equal(sumarHorasLaborables('2027-01-15T04:00:00Z', 4).toISOString(), '2027-01-15T12:00:00.000Z');
  // El 28 de marzo de 2027 Madrid pasa a UTC+2.
  assert.equal(sumarHorasLaborables('2027-03-26T16:00:00Z', 4).toISOString(), '2027-03-29T10:00:00.000Z');
  assert.equal(sumarDiasLaborables('2027-01-15T15:00:00Z', 2).toISOString(), '2027-01-19T22:59:59.000Z');
  assert.equal(diaMadrid('2027-01-15T23:30:00Z'), '2027-01-16');
});

test('un proyecto de principio a fin', () => {
  const g = guion();
  assert.deepEqual(
    tareas(g.p, g.ahora).map((t) => [t.para, t.que]),
    [
      ['cliente', 'aceptar'],
      ['proveedor', 'aceptar'],
    ],
  );
  g.no('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['x', 'x'] }, /no se puede enviar/);
  g.no('cliente', { tipo: 'abrir', motivo: 'otro', entregaId: null, urgente: false, texto: 'x' }, /no ha empezado/);
  g.firmado().no('cliente', { tipo: 'aceptar_acuerdo' }, /Ya has aceptado/);
  assert.equal(g.p.version, 2);
  assert.deepEqual(
    tareas(g.p, g.ahora).map((t) => [t.para, t.que, t.antesDe, t.vencida]),
    [['proveedor', 'enviar', '2027-01-20', false]],
  );
  g.no('cliente', { tipo: 'enviar', entregaId: 'a', evidencias: ['x', 'x'] }, /Solo el proveedor/);
  g.no('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['x'] }, /Falta contestar/);
  g.no('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['', ''] }, /al menos/);
  g.no('proveedor', { tipo: 'enviar', entregaId: 'b', evidencias: ['x', 'x'] }, /no se puede enviar/);
  g.no('proveedor', { tipo: 'enviar', entregaId: 'z', evidencias: ['x', 'x'] }, /no existe/);
  g.hace('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['x', ''] });
  g.no('proveedor', { tipo: 'aprobar', entregaId: 'a' }, /Solo el cliente/);
  g.hace('cliente', { tipo: 'pedir_cambios', entregaId: 'a', motivo: 'Falta el segundo punto' });
  assert.equal(tareas(g.p, g.ahora)[0]!.que, 'corregir');
  g.no('cliente', { tipo: 'aprobar', entregaId: 'a' }, /no está pendiente/);
  g.entrega('a').no('cliente', { tipo: 'aprobar', entregaId: 'a' }, /no está pendiente/);
  assert.equal(g.p.entregas[0]!.envios.length, 2);
  assert.equal(g.p.entregas[1]!.estado, 'en_curso');

  const antes = g.p.version;
  g.hace('cliente', { tipo: 'mensaje', texto: 'Gracias' });
  assert.equal(g.p.version, antes, 'hablar no invalida lo que el otro está decidiendo');
  g.no('cliente', notas.cliente(5), /al terminar/);
  g.entrega('b');
  assert.deepEqual(
    tareas(g.p, g.ahora).map((t) => t.que),
    ['valorar', 'valorar'],
  );
});

test('una incidencia bloquea el pago, tiene plazo y puede acabar en mediación', () => {
  const g = guion()
    .firmado()
    .hace('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['x', 'x'] });
  const i = g.abre('cliente', 'a', true);
  assert.equal(bloqueada(g.p, 'a'), true);
  g.no('cliente', { tipo: 'aprobar', entregaId: 'a' }, /incidencia abierta/);
  assert.equal(tareas(g.p, g.ahora)[0]!.que, 'responder');
  g.no('cliente', { tipo: 'mediar', incidenciaId: i, texto: 'x' }, /esperar/);
  g.no('proveedor', { tipo: 'resolver', incidenciaId: i }, /quien abrió/);
  g.no('landu', { tipo: 'proponer', incidenciaId: i, medida: 'x' }, /mediación/);
  g.no('landu', { tipo: 'cerrar_sin_acuerdo', incidenciaId: i, motivo: 'x', responsable: null }, /después de mediar/);
  // Sin respuesta y con el plazo vencido, se puede pedir mediación.
  g.en('2027-01-12T10:00:00Z').hace('cliente', { tipo: 'mediar', incidenciaId: i, texto: 'No contestan' });
  g.no('cliente', { tipo: 'mediar', incidenciaId: i, texto: 'x' }, /ya está mediando/);
  g.no('cliente', { tipo: 'contestar_medida', incidenciaId: i, acepta: true }, /ninguna salida/);
  g.hace('landu', { tipo: 'proponer', incidenciaId: i, medida: 'Se arregla en 5 días' });
  g.hace('cliente', { tipo: 'contestar_medida', incidenciaId: i, acepta: true });
  g.no('cliente', { tipo: 'contestar_medida', incidenciaId: i, acepta: true }, /Falta la otra parte/);
  assert.deepEqual(
    tareas(g.p, g.ahora)
      .filter((t) => t.que === 'contestar_medida')
      .map((t) => t.para),
    ['proveedor'],
  );
  g.hace('proveedor', { tipo: 'contestar_medida', incidenciaId: i, acepta: false });
  assert.equal(tareas(g.p, g.ahora)[0]!.para, 'landu');
  g.hace('landu', { tipo: 'proponer', incidenciaId: i, medida: 'Otra salida' });
  assert.deepEqual(g.p.incidencias[0]!.acepta, { cliente: false, proveedor: false });
  g.hace('cliente', { tipo: 'contestar_medida', incidenciaId: i, acepta: true });
  g.hace('proveedor', { tipo: 'contestar_medida', incidenciaId: i, acepta: true });
  assert.equal(g.p.incidencias[0]!.estado, 'resuelta');
  g.no('proveedor', { tipo: 'responder', incidenciaId: i, texto: 'x' }, /ya está cerrada/);
  g.hace('cliente', { tipo: 'aprobar', entregaId: 'a' });

  const delProveedor = g.abre('proveedor', 'b');
  assert.equal(bloqueada(g.p, 'b'), false, 'el proveedor no puede bloquear su propia entrega');
  g.hace('cliente', { tipo: 'responder', incidenciaId: delProveedor, texto: 'Lo miro' });
  assert.equal(tareas(g.p, g.ahora)[0]!.que, 'confirmar');
  g.hace('proveedor', { tipo: 'resolver', incidenciaId: delProveedor });
});

test('cancelar: antes de aceptar basta uno; después, los dos, y sin dejar entregas en el aire', () => {
  const antes = guion()
    .hace('cliente', { tipo: 'aceptar_acuerdo' })
    .hace('proveedor', { tipo: 'cancelar', motivo: 'x' });
  assert.equal(resumir(antes.p, 'cliente', antes.ahora).estado, 'cancelado');
  assert.deepEqual(tareas(antes.p, antes.ahora), []);
  antes.no('proveedor', { tipo: 'aceptar_acuerdo' }, /está cancelado/).no('cliente', notas.cliente(5), /al terminar/);

  const g = guion()
    .firmado()
    .entrega('a')
    .no('cliente', { tipo: 'contestar_cancelacion', acepta: true }, /Nadie ha pedido/)
    .hace('cliente', { tipo: 'cancelar', motivo: 'Cambia la dirección' })
    .no('proveedor', { tipo: 'cancelar', motivo: 'x' }, /Ya hay una petición/)
    .no('cliente', { tipo: 'contestar_cancelacion', acepta: true }, /otra parte/);
  assert.equal(tareas(g.p, g.ahora).find((t) => t.que === 'contestar_cancelacion')!.para, 'proveedor');
  g.hace('proveedor', { tipo: 'contestar_cancelacion', acepta: false });
  assert.match(g.p.mensajes.at(-1)!.texto, /No acepto cancelar.*Cambia la dirección/);
  g.hace('cliente', { tipo: 'cancelar', motivo: 'Otra vez' });
  g.hace('proveedor', { tipo: 'enviar', entregaId: 'b', evidencias: ['x', 'x'] });
  g.no('landu', { tipo: 'contestar_cancelacion', acepta: true }, /aprobar o devolver/);
  g.hace('cliente', { tipo: 'pedir_cambios', entregaId: 'b', motivo: 'x' });
  g.hace('landu', { tipo: 'contestar_cancelacion', acepta: true });
  assert.deepEqual(
    pagosDe([g.p], 'cliente').map((x) => x.entregaId),
    ['a'],
    'solo queda lo aprobado',
  );
  assert.deepEqual(
    tareas(g.p, g.ahora).map((t) => t.que),
    ['valorar', 'valorar'],
  );
  g.hace('cliente', notas.cliente(4)).no('cliente', { tipo: 'aprobar', entregaId: 'b' }, /está cancelado/);
  assert.equal(calcularRelaciones([g.p], 'cliente', new Set())[0]!.enMarcha, 0);

  // Si se aprueba la última entrega con la petición sin contestar, el proyecto termina: ya no hay nada que cancelar.
  const fin = guion().firmado().entrega('a').hace('cliente', { tipo: 'cancelar', motivo: 'x' }).entrega('b');
  assert.deepEqual(
    tareas(fin.p, fin.ahora).map((t) => t.que),
    ['valorar', 'valorar'],
  );
  fin.no('proveedor', { tipo: 'contestar_cancelacion', acepta: true }, /Nadie ha pedido/);
  assert.equal(resumir(fin.p, 'cliente', fin.ahora).estado, 'terminado');

  const tarde = guion().firmado().en('2027-01-25T10:00:00Z').hace('cliente', { tipo: 'cancelar', motivo: 'x' });
  tarde.hace('proveedor', { tipo: 'contestar_cancelacion', acepta: true });
  assert.equal(calcularReputacion([tarde.p], 'proveedor', tarde.ahora).aTiempo.porcentaje, 0, 'ya iba tarde');
});

test('ninguno ve la nota del otro hasta que se cierran las valoraciones', () => {
  const g = guion().firmado().entrega('a').entrega('b');
  g.no('cliente', { ...notas.cliente(5), puntos: { plazos: 5 } }, /todos los apartados/);
  g.no('cliente', { ...notas.cliente(5), puntos: { ...notas.cliente(5).puntos, trato: 6 } }, /todos los apartados/);
  g.hace('cliente', notas.cliente(2)).no('cliente', notas.cliente(5), /Ya has enviado/);
  assert.equal(vistaDe(g.p, 'proveedor', g.ahora).valoraciones.cliente, null);
  assert.ok(vistaDe(g.p, 'cliente', g.ahora).valoraciones.cliente);
  assert.equal(calcularReputacion([g.p], 'proveedor', g.ahora).valoraciones, 0, 'tampoco se deduce de la reputación');

  // Si el otro no valora, a los 14 días se ve y ya no puede contestar con otra nota.
  const tarde = new Date(g.ahora.getTime() + 15 * DIA);
  assert.equal(valoracionesVisibles(g.p, tarde), true);
  assert.equal(vistaDe(g.p, 'proveedor', tarde).valoraciones.cliente?.puntos.plazos, 2);
  g.ahora = tarde;
  g.no('proveedor', notas.proveedor(1), /plazo para valorar/);
  assert.deepEqual(tareas(g.p, tarde), []);
});

/** Proyectos terminados y valorados, uno por semana. */
function historial(cuantos: number, nota: (i: number) => number, cliente = (i: number) => `c${i}`): Proyecto[] {
  return Array.from({ length: cuantos }, (_, i) =>
    guion(nuevo({ cliente: { id: cliente(i), nombre: `Cliente ${cliente(i)}` } }), '2027-01-11T10:00:00Z')
      .firmado()
      .entrega('a')
      .entrega('b')
      .hace('cliente', notas.cliente(nota(i), 'Muy bien'))
      .hace('proveedor', notas.proveedor(5)),
  ).map((g) => g.p);
}
const HOY = new Date('2027-01-25T10:00:00Z');

test('sin historial no hay nota ni nivel, y con menos de tres valoraciones no se enseña a otros', () => {
  const vacia = calcularReputacion([], 'proveedor', HOY);
  assert.deepEqual([vacia.nota, vacia.nivel, vacia.faltan, vacia.aTiempo.porcentaje], [null, 'nuevo', 3, null]);
  assert.equal(vacia.tendencia.length, 6);
  assert.deepEqual([vacia.tendencia[0]!.mes, vacia.tendencia[5]!.mes], ['2026-08', '2027-01']);

  const dos = calcularReputacion(
    historial(2, () => 5),
    'proveedor',
    HOY,
  );
  assert.deepEqual([dos.nota, dos.nivel, dos.faltan], [5, 'nuevo', 1]);
  assert.deepEqual(publica(dos), { nota: null, valoraciones: 2, nivel: 'nuevo', aTiempo: null });
});

test('el nivel sube con todos los requisitos y dice qué falta', () => {
  const r = calcularReputacion(
    historial(6, (i) => (i < 4 ? 4 : 5)),
    'proveedor',
    HOY,
  );
  assert.equal(r.nota, 4.3, 'se redondea hacia abajo');
  assert.equal(r.nivel, 'fiable');
  assert.equal(r.siguiente!.nivel, 'destacado');
  assert.deepEqual(
    r.siguiente!.requisitos.filter((q) => !q.cumple).map((q) => q.que),
    ['nota'],
  );
  assert.ok(r.siguiente!.progreso > 90 && r.siguiente!.progreso < 100);
  const tope = calcularReputacion(
    historial(12, () => 5),
    'proveedor',
    HOY,
  );
  assert.deepEqual([tope.nivel, tope.siguiente], ['referente', null]);
  // Pasado un año, la nota deja de contar y hay que volver a ganarla.
  const despues = calcularReputacion(
    historial(12, () => 5),
    'proveedor',
    new Date('2028-03-01T10:00:00Z'),
  );
  assert.deepEqual([despues.nivel, despues.nota], ['nuevo', null]);
  assert.equal(despues.logros.find((l) => l.id === 'pleno')!.conseguido, true, 'los logros no se pierden');
});

test('las entregas tarde o sin enviar cuentan, y la racha se corta', () => {
  const g = guion().firmado();
  assert.equal(calcularReputacion([g.p], 'proveedor', new Date('2027-01-21T10:00:00Z')).aTiempo.porcentaje, 0);
  g.en('2027-01-21T10:00:00Z').entrega('a').entrega('b');
  const r = calcularReputacion([g.p], 'proveedor', HOY);
  assert.deepEqual(r.aTiempo, { bien: 1, total: 2, porcentaje: 50, racha: 1 });

  // El cliente también tiene plazo: 5 días laborables para revisar.
  const c = guion()
    .firmado()
    .hace('proveedor', { tipo: 'enviar', entregaId: 'a', evidencias: ['x', 'x'] });
  assert.equal(calcularReputacion([c.p], 'cliente', new Date('2027-01-18T10:00:00Z')).aTiempo.total, 0);
  assert.equal(calcularReputacion([c.p], 'cliente', new Date('2027-01-19T10:00:00Z')).aTiempo.porcentaje, 0);
});

test('las incidencias del mes, las que siguen abiertas y las que no se resolvieron', () => {
  const g = guion().firmado();
  const antigua = g.abre();
  g.en('2027-01-12T10:00:00Z').hace('proveedor', { tipo: 'responder', incidenciaId: antigua, texto: 'Voy' });
  g.hace('cliente', { tipo: 'resolver', incidenciaId: antigua });
  const sinArreglo = g.en('2027-02-15T10:00:00Z').abre();
  g.en('2027-02-22T10:00:00Z').hace('cliente', { tipo: 'mediar', incidenciaId: sinArreglo, texto: 'Nadie contesta' });
  g.hace('landu', { tipo: 'cerrar_sin_acuerdo', incidenciaId: sinArreglo, motivo: 'x', responsable: 'proveedor' });
  const abierta = g.abre();
  g.abre('proveedor');
  const r = calcularReputacion([g.p], 'proveedor', new Date('2027-02-23T10:00:00Z'));
  assert.deepEqual(
    { ...r.mes, desde: '' },
    { desde: '', abiertas: 2, resueltas: 0, mediadas: 1, enPlazo: 0, tarde: 1 },
  );
  assert.deepEqual(
    r.incidenciasMes.map((i) => i.id),
    [abierta, sinArreglo],
  );
  assert.deepEqual(
    r.sinCerrar.map((i) => i.id),
    [abierta],
  );
  assert.deepEqual(
    r.sinSolucion.map((i) => i.id),
    [sinArreglo],
  );
  assert.equal(r.siguiente!.requisitos.find((q) => q.que === 'sin_solucion')!.cumple, false);
  // Meses después sigue contando como abierta aunque ya no sea del mes.
  const luego = calcularReputacion([g.p], 'proveedor', new Date('2027-06-01T10:00:00Z'));
  assert.equal(luego.mes.abiertas, 0);
  assert.equal(luego.incidenciasMes.length, 1);
  assert.equal(calcularReputacion([g.p], 'cliente', HOY).mes.abiertas, 1, 'cada uno responde de las que recibe');
});

test('las relaciones ordenan por confianza y por trabajo en común', () => {
  const lista = historial(
    4,
    (i) => (i ? 5 : 3),
    (i) => (i < 3 ? 'c1' : 'c2'),
  );
  const sinConfianza = calcularRelaciones(lista, 'proveedor', new Set());
  assert.deepEqual(
    sinConfianza.map((r) => [r.empresa.id, r.proyectos, r.aprobadoCent]),
    [
      ['c1', 3, 900_000],
      ['c2', 1, 300_000],
    ],
  );
  assert.equal(calcularRelaciones(lista, 'proveedor', new Set(['c2']))[0]!.empresa.id, 'c2');
  assert.deepEqual(calcularRelaciones([nuevo()], 'cliente', new Set()), [], 'sin firmar no hay relación');
  assert.equal(calcularRelaciones(lista, 'cliente', new Set())[0]!.tuNota, 4.5);
  assert.equal(calcularReputacion(lista, 'proveedor', HOY).logros.find((l) => l.id === 'repiten')!.conseguido, true);
});

test('el resumen y los pagos salen de las entregas', () => {
  const g = guion();
  assert.equal(resumir(g.p, 'cliente', g.ahora).estado, 'por_aceptar');
  assert.deepEqual(pagosDe([g.p], 'cliente'), []);
  g.firmado().entrega('a');
  const r = resumir(g.p, 'cliente', g.ahora);
  assert.deepEqual(
    [r.estado, r.con, r.aprobadas, r.aprobadoCent, r.totalCent, r.teToca],
    ['en_marcha', 'Equipo Uno', 1, 100_000, 300_000, false],
  );
  assert.equal(g.p.entregas[0]!.envios[0]!.revisadoPor, 'Ana');
  assert.deepEqual(
    pagosDe([g.p], 'proveedor').map((x) => [x.entregaId, x.estado, x.con]),
    [
      ['b', 'en_curso', 'Cliente Uno'],
      ['a', 'aprobada', 'Cliente Uno'],
    ],
  );
  assert.equal(resumir(g.entrega('b').p, 'cliente', g.ahora).estado, 'terminado');
});
