import assert from 'node:assert/strict';
import test from 'node:test';
import {
  accionesIdea,
  actuarIdea,
  dominioPropio,
  nombreDeCorreo,
  pistasIdea,
  puedeVerIdea,
  ReglaError,
  SIN_NOMBRE,
  type AccionIdea,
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
  reto: null,
  archivada: false,
};
const texto = { titulo: 'Partes sin papel', descripcion: 'Cada día se copian 40 partes.', alcance: 'Excel' };

test('quien propone ve y cambia lo suyo, pero no decide', () => {
  assert.deepEqual(accionesIdea(idea, autora), ['mejorar', 'retirar']);
  assert.deepEqual(accionesIdea(idea, otro), []);
  assert.equal(puedeVerIdea(idea, otro), false);
  for (const accion of [
    { tipo: 'aprobar' },
    { tipo: 'interna', nota: '' },
    { tipo: 'descartar', motivo: 'No' },
  ] as AccionIdea[])
    assert.throws(() => actuarIdea(idea, autora, accion, ctx), ReglaError);
  assert.equal(actuarIdea(idea, autora, { tipo: 'retirar' }, ctx).estado, 'retirada');
  // Sin identificador no es de nadie, aunque la idea tampoco lo tenga.
  assert.equal(puedeVerIdea({ ...idea, autor: { id: null, nombre: 'X' } }, { id: null, papel: 'equipo' }), false);
});

test('un responsable la mejora, la aprueba, la descarta o la deja para casa, y todo queda registrado', () => {
  const mejor = actuarIdea(idea, jefa, { tipo: 'mejorar', ...texto }, ctx);
  assert.equal(mejor.titulo, texto.titulo);
  assert.equal(mejor.version, 1);
  assert.equal(idea.titulo, 'Partes a mano');
  const enviada = actuarIdea(mejor, sinCorreo, { tipo: 'aprobar' }, ctx);
  assert.equal(enviada.estado, 'enviada');
  assert.deepEqual(accionesIdea(enviada, jefa), []);
  // Si Landu no la lleva adelante, la empresa vuelve a decidir.
  assert.deepEqual(accionesIdea({ ...enviada, archivada: true }, jefa), ['reabrir']);
  assert.deepEqual(accionesIdea({ ...enviada, archivada: true }, autora), []);
  assert.equal(actuarIdea({ ...enviada, archivada: true }, jefa, { tipo: 'reabrir' }, ctx).archivada, false);
  assert.throws(() => actuarIdea(enviada, jefa, { tipo: 'interna', nota: '' }, ctx), /ya está decidida/);

  const interna = actuarIdea(mejor, jefa, { tipo: 'interna', nota: 'Lo lleva Informática' }, ctx);
  assert.deepEqual(accionesIdea(interna, autora), []);
  const resuelta = actuarIdea(interna, jefa, { tipo: 'resolver', nota: 'Plantilla nueva' }, ctx);
  assert.equal(resuelta.estado, 'resuelta');
  assert.deepEqual(
    resuelta.pasos.map((p) => [p.que, p.persona, p.nota]),
    [
      ['mejorada', 'Ana', ''],
      ['interna', 'Ana', 'Lo lleva Informática'],
      ['resuelta', 'Ana', 'Plantilla nueva'],
    ],
  );
  assert.equal(actuarIdea(interna, jefa, { tipo: 'reabrir' }, ctx).estado, 'recibida');
  const fuera = actuarIdea(idea, jefa, { tipo: 'descartar', motivo: 'Ya existe' }, ctx);
  assert.equal(fuera.estado, 'descartada');
  assert.deepEqual(accionesIdea(fuera, jefa), ['reabrir']);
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
