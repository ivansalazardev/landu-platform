import assert from 'node:assert/strict';
import test from 'node:test';
import {
  avisoQueToca,
  avisosQueFaltan,
  cierraPronto,
  componer,
  esTecnologica,
  instanteMadrid,
  licitacionesPara,
  numeroDe,
  ordenar,
  parecidas,
  resumirLicitacion,
  rutaDe,
  seleccionada,
  SELECCION,
  situacionDe,
  tecnologiaDe,
  tituloLimpio,
  zonaDe,
  type AvisoOficial,
  type Clasificable,
  type ResumenLicitacion,
} from '../src/index.js';

const c = (titulo: string, cpv: string[] = [], tipo: Clasificable['tipo'] = 'servicios') => ({ titulo, cpv, tipo });

test('es de tecnología por su código, por su título o por los dos juntos', () => {
  assert.ok(esTecnologica(c('Servicio anual', ['72000000'])));
  assert.ok(esTecnologica(c('Oficina de ciberseguridad', ['79000000'])));
  assert.ok(esTecnologica(c('Consultoría de la plataforma municipal', ['79000000', '72200000'])));
  assert.ok(!esTecnologica(c('Consultoría de personal', ['79000000', '72200000'])));
  assert.ok(!esTecnologica(c('Limpieza', ['90910000'])));
  assert.ok(!esTecnologica(c('Telecontrol de la red', ['72000000'], 'obras')));
  assert.ok(!esTecnologica(c('Sin código')));
  assert.ok(!esTecnologica(c('Prótesis y aplicación móvil para pacientes', ['33141750', '48000000'], 'suministros')));
  assert.ok(!esTecnologica(c('Delegado de protección de datos', ['79417000', '72000000'])));
});

test('el tipo sale de lo más concreto que dice el título', () => {
  for (const [titulo, tipo] of [
    ['Asistente con inteligencia artificial para la sede electrónica', 'Inteligencia artificial'],
    ['Seguridad informática', 'Ciberseguridad'],
    ['Auditoría del ENS', 'Ciberseguridad'],
    ['Servicio de SIEM', 'Ciberseguridad'],
    ['Mantenimiento de Siemens NX', 'Software de gestión'],
    ['Tramitació per als ens locals', 'Software de gestión'],
    ['Suscripciones de licencias', 'Licencias y equipos'],
    ['Telecontrol del agua', 'Datos y sensores'],
    ['Nuevo portal municipal', 'Webs y aplicaciones'],
    ['ERP corporativo', 'Software de gestión'],
    ['Soporte a personas usuarias', 'Sistemas y soporte'],
    ['Servicios varios', 'Software de gestión'],
  ])
    assert.equal(tecnologiaDe(c(titulo!)), tipo, titulo);
  assert.equal(tecnologiaDe(c('Servicios varios', ['72300000'])), 'Datos y sensores');
  assert.equal(tecnologiaDe(c('Servicios varios', ['72500000'])), 'Sistemas y soporte');
  assert.equal(tecnologiaDe(c('Compra varia', [], 'suministros')), 'Licencias y equipos');
});

test('la comunidad sale del código de región, aunque sea el de una provincia o una isla', () => {
  assert.equal(zonaDe('ES213'), 'Euskadi');
  assert.equal(zonaDe('ES70'), 'Canarias');
  assert.equal(zonaDe('ES'), 'Ámbito estatal');
  assert.equal(zonaDe(null), 'Ámbito estatal');
});

test('el plazo se guarda en hora de España, en invierno y en verano', () => {
  assert.equal(instanteMadrid('2027-01-15', '13:00').toISOString(), '2027-01-15T12:00:00.000Z');
  assert.equal(instanteMadrid('2027-07-15', '13:00').toISOString(), '2027-07-15T11:00:00.000Z');
});

test('el título se entiende y la dirección de la ficha sale de él', () => {
  assert.equal(tituloLimpio('El objeto del contrato es la  implantación de un ERP.'), 'La implantación de un ERP');
  for (const inicio of [
    'El objeto consiste en ',
    'Constituye el objeto de este Pliego ',
    'El objeto del presente contrato consiste en ',
    'El presente contrato de servicios tiene como objeto ',
    'Contrato que tiene por objeto ',
    'El present Acord Marc té com objecte ',
    "L'objecte d'aquest contracte és ",
  ])
    assert.equal(tituloLimpio(`${inicio}la web municipal`), 'La web municipal', inicio);
  assert.equal(tituloLimpio('Gestión de objetos digitales'), 'Gestión de objetos digitales');
  assert.equal(tituloLimpio('SUMINISTRO DE UN PROGRAMA'), 'Suministro de un programa');
  assert.equal(rutaDe('Implantación de un ERP para la Ñora', '123'), 'implantacion-erp-nora-123');
  assert.equal(numeroDe('implantacion-erp-nora-123'), '123');
  assert.equal(numeroDe('sin-numero'), null);
  const larga = rutaDe(`${'palabralarguisima '.repeat(9)}`, '123');
  assert.ok(larga.length < 100 && larga.endsWith('-123'));
  // Una elegida a mano conserva la dirección que ya tenía, se llame como se llame el anuncio.
  assert.equal(rutaDe('Otro nombre', numeroDe(SELECCION[0]!.ruta)!), SELECCION[0]!.ruta);
});

const AHORA = new Date('2026-12-26T12:00:00Z');
const aviso: AvisoOficial = {
  id: 'https://fuente.example/9',
  numero: '9',
  estado: 'PUB',
  procedimiento: '1',
  titulo: 'Programa de turnos',
  organismo: 'Ayuntamiento Inventado',
  zona: 'Asturias',
  tecnologia: 'Software de gestión',
  expediente: 'E9',
  cpv: ['48000000'],
  importe: null,
  estimado: null,
  duracion: '',
  cierra: '2027-01-10T12:00:00.000Z',
  criterios: [],
  solvencia: [],
  enlace: 'https://fuente.example/ver/9',
  actualizado: '2026-12-20T12:00:00.000Z',
};

test('una licitación está abierta hasta el minuto en que vence', () => {
  const s = (estado: string, cierra: string | null, ahora = AHORA) => situacionDe({ estado, cierra }, ahora);
  assert.equal(s('PUB', aviso.cierra), 'abierta');
  assert.equal(s('PUB', aviso.cierra, new Date(aviso.cierra!)), 'cerrada');
  assert.equal(s('PUB', null), 'cerrada');
  assert.equal(s('EV', aviso.cierra), 'cerrada');
  assert.equal(s('ADJ', aviso.cierra), 'adjudicada');
  assert.equal(s('RES', aviso.cierra), 'cerrada');
  assert.equal(s('ANUL', aviso.cierra), 'anulada');
});

test('la explicación es de Landu y el plazo, el importe y la situación, de la fuente', () => {
  const s = SELECCION[0]!;
  const sola = componer(s.ruta, null, s, AHORA);
  assert.equal(sola.cierra, s.cierra);
  assert.equal(sola.importe, s.importe);
  const junta = componer(s.ruta, { ...aviso, importe: 5, estado: 'ANUL' }, s, AHORA);
  assert.equal(junta.titulo, s.titulo);
  assert.equal(junta.aportacion?.piden, s.piden);
  assert.equal(junta.cierra, aviso.cierra);
  assert.equal(junta.importe, 5);
  assert.equal(junta.situacion, 'anulada');
  // El resumen se escribió antes de este cambio: lo que puntúa y lo que piden ya no es de fiar.
  const criterios: [string, number][] = [['Precio', 100]];
  const nuevo = componer(s.ruta, { ...aviso, criterios, actualizado: '2027-01-08T10:00:00Z' }, s, AHORA);
  assert.deepEqual(nuevo.criterios, criterios);
  assert.deepEqual(
    componer(s.ruta, { ...aviso, criterios, actualizado: s.actualizado }, s, AHORA).criterios,
    s.criterios,
  );
  const suelta = componer('programa-turnos-9', aviso, undefined, AHORA);
  assert.equal(suelta.aportacion, null);
  assert.equal(suelta.encaja, '');
  assert.equal(suelta.oficial, 'Programa de turnos');
});

test('primero las explicadas y luego por plazo; las parecidas nunca son la misma', () => {
  const l = (ruta: string, dia: string, encaja = '', zona = 'Asturias') => ({
    ...resumirLicitacion(componer(ruta, { ...aviso, zona, cierra: `2027-01-${dia}T12:00:00Z` }, undefined, AHORA)),
    encaja,
  });
  const todas = [l('c', '03'), l('a', '20', 'quien sea'), l('b', '02'), l('bb', '02'), l('z', '01', '', 'Murcia')];
  assert.deepEqual(
    ordenar(todas).map((x) => x.ruta),
    ['a', 'z', 'b', 'bb', 'c'],
  );
  assert.deepEqual(
    parecidas(todas[0]!, todas).map((x) => x.ruta),
    ['a', 'b', 'bb'],
  );
  assert.deepEqual(parecidas({ ...todas[0]!, tecnologia: 'Ciberseguridad', zona: 'Madrid' }, todas), []);
});

test('cada elegida a mano tiene dirección propia, texto de Landu y datos coherentes', () => {
  assert.equal(new Set(SELECCION.map((l) => l.ruta)).size, SELECCION.length);
  assert.equal(new Set(SELECCION.map((l) => l.enlace)).size, SELECCION.length);
  for (const l of SELECCION) {
    assert.match(l.ruta, /^[a-z0-9-]+-\d+$/);
    assert.equal(seleccionada(numeroDe(l.ruta)!), l);
    assert.match(l.enlace, /^https:\/\//);
    assert.match(l.cierra, /[+-]\d\d:\d\d$/);
    assert.ok(l.estimado >= l.importe, l.ruta);
    assert.ok(l.piden.length > 100 && l.complica.length > 60 && l.encaja, l.ruta);
    const pesos = l.criterios.reduce((s, [, n]) => s + n, 0);
    assert.ok(pesos === 0 || pesos === 100, l.ruta);
  }
});

test('a un proveedor se le enseñan las licitaciones que tienen que ver con lo que sabe hacer', () => {
  const l = (titulo: string, tecnologia: string) => ({ ...base, titulo, tecnologia });
  const base = { ruta: 'r', organismo: 'O', zona: 'Madrid', importe: null, cierra: '2027-01-20T12:00:00Z', encaja: '' };
  const lista = [
    l('Asistente virtual para la atención ciudadana', 'Inteligencia artificial'),
    l('Renovación del programa de nóminas', 'Software de gestión'),
    l('Mantenimiento de scripts en Python', 'Sistemas y soporte'),
    l('Audiencia y diario oficial', 'Webs y aplicaciones'),
    l('Sensores de nivel', 'Datos y sensores'),
    l('Auditoría de cumplimiento', 'Ciberseguridad'),
  ] as ResumenLicitacion[];
  const para = (...habilidades: string[]) =>
    licitacionesPara(lista, { habilidades }).map((x) => [lista.indexOf(x.l), x.por]);
  assert.deepEqual(para('Agentes de IA', 'Python'), [
    [0, ['Agentes de IA']],
    [2, ['Python']],
  ]);
  // Una palabra corta no casa con el trozo de otra: «IA» no es «audiencia».
  assert.deepEqual(para('IA'), [[0, ['IA']]]);
  // Con las palabras que usa la gente. Cada una con lo suyo y con nada más.
  const de = (h: string) => para(h).map(([n]) => lista[n as number]!.tecnologia);
  for (const [habilidad, ...suyas] of [
    ['Desarrollo de software', 'Software de gestión', 'Webs y aplicaciones'],
    ['Java', 'Software de gestión', 'Webs y aplicaciones'],
    ['Aplicación móvil', 'Webs y aplicaciones'],
    ['Visión por computador', 'Inteligencia artificial'],
    ['Redes neuronales', 'Inteligencia artificial'],
    ['Business intelligence', 'Datos y sensores'],
    ['Seguridad informática', 'Ciberseguridad'],
    ['Protección de datos'],
    ['Redes sociales'],
  ] as const)
    assert.deepEqual(de(habilidad), [...suyas], habilidad);
  assert.deepEqual(para('C++ (embebido)'), []);
  assert.deepEqual(licitacionesPara(lista, null), []);
  assert.deepEqual(para(), []);
});

test('de una guardada se avisa a los 7 y a los 2 días de que cierre, una vez cada uno', () => {
  const dia = (n: number, hora = '12:00') => new Date(`2027-01-${String(n).padStart(2, '0')}T${hora}:00Z`);
  const cierra = dia(20).toISOString();
  const toca = (guardada: Date, avisada: Date | null, ahora: Date, hasta = cierra) =>
    avisoQueToca({ cierra: hasta, guardadaAt: guardada, avisadaAt: avisada }, ahora)?.getTime();
  assert.deepEqual(avisosQueFaltan(cierra, dia(1)), [dia(13), dia(18)]);
  assert.deepEqual(avisosQueFaltan(cierra, dia(14)), [dia(18)]);
  assert.deepEqual(avisosQueFaltan(cierra, dia(19)), []);

  assert.equal(toca(dia(1), null, dia(13, '11:59')), undefined);
  assert.equal(toca(dia(1), null, dia(13)), dia(13).getTime());
  assert.equal(toca(dia(1), dia(13, '12:03'), dia(17)), undefined);
  assert.equal(toca(dia(1), dia(13, '12:03'), dia(18)), dia(18).getTime());
  // Si el servicio ha estado parado, sale uno solo: el último.
  assert.equal(toca(dia(1), null, dia(19)), dia(18).getTime());
  // Guardada ya en la última semana: el primero sobra. Cerrada o sin plazo: ninguno.
  assert.equal(toca(dia(14), null, dia(15)), undefined);
  assert.equal(toca(dia(14), null, dia(18)), dia(18).getTime());
  assert.equal(toca(dia(1), null, dia(20)), undefined);
  assert.equal(toca(dia(1), null, dia(20), ''), undefined);
  // Con el plazo ampliado se vuelve a avisar.
  assert.equal(toca(dia(1), dia(18), dia(24), dia(30).toISOString()), dia(23).getTime());

  assert.equal(cierraPronto(cierra, dia(12)), false);
  assert.equal(cierraPronto(cierra, dia(13)), true);
  assert.equal(cierraPronto(cierra, dia(20)), false);
});
