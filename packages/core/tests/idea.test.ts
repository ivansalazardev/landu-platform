import assert from 'node:assert/strict';
import test from 'node:test';
import {
  accionesIdea,
  admiteMaterial,
  conRespuesta,
  CUALQUIERA,
  encaja,
  noEncaja,
  PREGUNTAS_IDEA,
  preguntasPendientes,
  puedeQuitarArchivo,
  actuarIdea,
  dominioPropio,
  nombreDeCorreo,
  pistasIdea,
  puedeVerIdea,
  ReglaError,
  SIN_NOMBRE,
  type AccionIdea,
  type Busqueda,
  type PerfilProveedor,
  type Idea,
  type QuienIdea,
} from '../src/index.js';

const autora: QuienIdea = { id: 'a', papel: 'equipo' };
const otro: QuienIdea = { id: 'b', papel: 'equipo' };
const jefa: QuienIdea = { id: 'c', papel: 'responsable' };
const sinCorreo: QuienIdea = { id: null, papel: 'responsable' };
const ctx = { persona: 'Ana', ahora: new Date('2027-01-11T10:00:00Z') };
const idea: Idea = {
  id: 'i',
  version: 0,
  titulo: 'Partes a mano',
  descripcion: 'Pasamos los partes a mano.',
  alcance: '',
  estado: 'recibida',
  origen: 'conexion',
  autor: { id: 'a', nombre: 'Luis' },
  at: '2027-01-10T10:00:00Z',
  pasos: [],
  mensajes: [],
  archivos: [],
  busqueda: null,
  reto: null,
  archivada: false,
};
const busqueda: Busqueda = {
  persona: null,
  criterios: CUALQUIERA,
  paraTodos: true,
  invitados: [],
  sector: 'industria',
  provincia: 'Bizkaia',
  presupuesto: '',
  requisitos: '',
  proponerAntes: '2027-01-25',
};
const texto = { titulo: 'Partes sin papel', descripcion: 'Cada día se copian 40 partes.', alcance: 'Excel' };

test('quien propone ve y cambia lo suyo, pero no decide', () => {
  assert.deepEqual(accionesIdea(idea, autora), ['mejorar', 'retirar']);
  assert.deepEqual(accionesIdea(idea, otro), []);
  assert.equal(puedeVerIdea(idea, otro), false);
  for (const accion of [
    { tipo: 'aceptar' },
    { tipo: 'buscar', busqueda },
    { tipo: 'interna', nota: '' },
    { tipo: 'descartar', motivo: 'No' },
  ] as AccionIdea[])
    assert.throws(() => actuarIdea(idea, autora, accion, ctx), ReglaError);
  assert.equal(actuarIdea(idea, autora, { tipo: 'retirar' }, ctx).estado, 'retirada');
  // Sin identificador no es de nadie, aunque la idea tampoco lo tenga.
  assert.equal(puedeVerIdea({ ...idea, autor: { id: null, nombre: 'X' } }, { id: null, papel: 'equipo' }), false);
});

test('se madura, se acepta y solo entonces se decide cómo se resuelve', () => {
  const mejor = actuarIdea(idea, jefa, { tipo: 'mejorar', ...texto }, ctx);
  assert.equal(mejor.titulo, texto.titulo);
  assert.equal(mejor.version, 1);
  assert.equal(idea.titulo, 'Partes a mano');
  for (const accion of [
    { tipo: 'buscar', busqueda },
    { tipo: 'interna', nota: '' },
  ] as AccionIdea[])
    assert.throws(() => actuarIdea(mejor, jefa, accion, ctx), /ya está decidida/, 'sin aceptar no se ejecuta');

  const aceptada = actuarIdea(mejor, jefa, { tipo: 'aceptar' }, ctx);
  assert.deepEqual(accionesIdea(aceptada, jefa), ['mejorar', 'buscar', 'interna', 'descartar', 'reabrir']);
  assert.deepEqual(accionesIdea(aceptada, autora), []);
  assert.equal(actuarIdea(aceptada, jefa, { tipo: 'reabrir' }, ctx).estado, 'recibida');

  const interna = actuarIdea(aceptada, jefa, { tipo: 'interna', nota: 'Lo lleva Informática' }, ctx);
  const resuelta = actuarIdea(interna, jefa, { tipo: 'resolver', nota: 'Plantilla nueva' }, ctx);
  assert.equal(resuelta.estado, 'resuelta');
  assert.deepEqual(
    resuelta.pasos.map((p) => [p.que, p.nota]),
    [
      ['mejorada', ''],
      ['aceptada', ''],
      ['interna', 'Lo lleva Informática'],
      ['resuelta', 'Plantilla nueva'],
    ],
  );
  assert.equal(actuarIdea(interna, jefa, { tipo: 'reabrir' }, ctx).estado, 'aceptada', 'puede acabar buscando fuera');
  const fuera = actuarIdea(idea, jefa, { tipo: 'descartar', motivo: 'Ya existe' }, ctx);
  assert.deepEqual(accionesIdea(fuera, jefa), ['reabrir']);
  assert.equal(actuarIdea(fuera, jefa, { tipo: 'reabrir' }, ctx).estado, 'recibida');
});

test('buscar fuera la manda a Landu con lo que se ha pedido', () => {
  const aceptada = actuarIdea(idea, sinCorreo, { tipo: 'aceptar' }, ctx);
  const buscar = (b: Partial<Busqueda>) =>
    actuarIdea(aceptada, jefa, { tipo: 'buscar', busqueda: { ...busqueda, ...b } }, ctx);
  assert.throws(() => buscar({ proponerAntes: '2027-01-10' }), /ya ha pasado/);
  assert.throws(() => buscar({ criterios: { ...CUALQUIERA, ambito: 'zona' } }), /provincia/);
  const enviada = buscar({ criterios: { ...CUALQUIERA, provincias: ['Bizkaia'] } });
  assert.equal(enviada.estado, 'enviada');
  assert.deepEqual(enviada.busqueda!.criterios.provincias, [], 'sin ámbito de zona, las provincias sobran');
  assert.deepEqual(accionesIdea(enviada, jefa), []);
  // Si Landu no la lleva adelante, la empresa vuelve a decidir cómo.
  const archivada = { ...enviada, archivada: true };
  assert.deepEqual(accionesIdea(archivada, jefa), ['reabrir']);
  assert.deepEqual(accionesIdea(archivada, autora), []);
  const otraVez = actuarIdea(archivada, jefa, { tipo: 'reabrir' }, ctx);
  assert.equal(otraVez.estado, 'aceptada');
  assert.equal(otraVez.archivada, false);
});

test('los archivos se añaden mientras está viva y no se quitan cuando ya los tiene Landu', () => {
  assert.equal(admiteMaterial(idea), true);
  assert.equal(puedeQuitarArchivo(idea), true);
  const enviada: Idea = { ...idea, estado: 'enviada' };
  assert.equal(admiteMaterial(enviada), true);
  assert.equal(puedeQuitarArchivo(enviada), false);
  // Ya decidida no admite más, pero se puede recuperar el espacio que ocupa.
  assert.equal(admiteMaterial({ ...idea, estado: 'resuelta' }), false);
  assert.equal(puedeQuitarArchivo({ ...idea, estado: 'resuelta' }), true);
});

test('las preguntas para desarrollarla no se repiten', () => {
  const t = conRespuesta(texto, PREGUNTAS_IDEA[0], ' Cada día ');
  assert.equal(t.alcance, 'Excel\n¿Cada cuánto pasa? Cada día');
  assert.deepEqual(preguntasPendientes(t), PREGUNTAS_IDEA.slice(1));
  assert.equal(conRespuesta({ ...texto, alcance: '' }, PREGUNTAS_IDEA[0], 'Nunca').alcance, '¿Cada cuánto pasa? Nunca');
});

test('un proveedor encaja si cumple todo lo que se pide', () => {
  const p: PerfilProveedor = {
    ofrece: 'proyectos',
    tipo: 'freelance',
    provincia: 'Bizkaia',
    trabajo: 'remoto',
    anos: 3,
    habilidades: [],
    casos: [],
  };
  assert.equal(encaja(CUALQUIERA, null), true);
  assert.deepEqual(
    noEncaja(
      {
        solucion: 'aplicacion',
        ambito: 'zona',
        provincias: ['Álava'],
        trabajo: 'presencial',
        tipo: 'empresa',
        experiencia: 'senior',
        inicio: 'pronto',
      },
      p,
    ),
    ['solucion', 'ambito', 'trabajo', 'tipo', 'experiencia'],
  );
  assert.equal(encaja({ ...CUALQUIERA, ambito: 'nacional' }, p), true);
  assert.equal(encaja({ ...CUALQUIERA, ambito: 'nacional' }, { ...p, provincia: 'fuera' }), false);
  assert.equal(encaja({ ...CUALQUIERA, ambito: 'nacional' }, null), false, 'sin perfil no se sabe');
  assert.equal(encaja({ ...CUALQUIERA, solucion: 'proyecto', experiencia: 'senior' }, { ...p, anos: 8 }), true);
  assert.equal(encaja({ ...CUALQUIERA, solucion: 'aplicacion' }, { ...p, ofrece: 'ambos' }), true);
});

test('avisa de lo que delata a la empresa', () => {
  assert.deepEqual(pistasIdea({ ...texto, alcance: 'En Conservas Ñora, ana@nora.example' }, 'Conservas Ñora S.L.'), [
    'correo',
    'nombre',
  ]);
  assert.deepEqual(pistasIdea(texto, 'Conservas Ñora S.L.'), []);
});

test('solo vale el dominio de correo de una empresa', () => {
  assert.equal(dominioPropio('Ana@Nora.example'), 'nora.example');
  for (const c of [
    'a@gmail.com',
    'a@yahoo.es',
    'a@outlook.com',
    'a@yahoo.co.uk',
    'a@hotmail.es',
    'a@rocketmail.com',
    'a@posteo.de',
    'a',
    'a@b',
    'a@b..c',
  ])
    assert.equal(dominioPropio(c), null, c);
  assert.equal(nombreDeCorreo('ana.lopez+x@nora.example'), 'Ana Lopez');
  assert.equal(nombreDeCorreo('123@nora.example'), SIN_NOMBRE);
  assert.equal(nombreDeCorreo('Pedidos@nora.example'), SIN_NOMBRE);
  assert.equal(nombreDeCorreo('compras.jon@nora.example'), 'Jon');
});
