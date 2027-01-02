import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HABILIDADES_HABITUALES,
  licitacionesPara,
  pantallasBienvenida,
  primerosPasos,
  TECNOLOGIAS,
  type PerfilProveedor,
  type ResumenLicitacion,
} from '../src/index.js';

const cliente = { parte: 'cliente', papel: 'responsable', perfil: null, datos: null } as const;
const proveedor = { ...cliente, parte: 'proveedor' } as const;
const perfil: PerfilProveedor = {
  ofrece: 'ambos',
  tipo: 'empresa',
  provincia: 'Madrid',
  trabajo: 'ambos',
  anos: 5,
  habilidades: [],
  casos: [],
};
const datos = { sector: 'industria', provincia: 'Bizkaia' };
test('a quien Landu aún no ha admitido no se le pide que invite', () => {
  const pasos = (enRevision: boolean) =>
    primerosPasos({ ...cliente, datos, enRevision }, { retos: 0, hayEquipo: false, oportunidades: 0 }).map(
      (p) => p.que,
    );
  assert.deepEqual(
    [pasos(false), pasos(true)],
    [
      ['empresa', 'reto', 'equipo'],
      ['empresa', 'reto'],
    ],
  );
});
const NADA = { retos: 0, hayEquipo: false, oportunidades: 0 };

test('la bienvenida pregunta solo lo que falta y acaba en algo que se puede hacer', () => {
  assert.deepEqual(pantallasBienvenida(cliente), ['empresa', 'reto']);
  assert.deepEqual(pantallasBienvenida({ ...cliente, datos: { ...datos, sector: '' } }), ['empresa', 'reto']);
  assert.deepEqual(pantallasBienvenida({ ...cliente, datos }), ['reto']);
  assert.deepEqual(pantallasBienvenida(proveedor), ['perfil', 'habilidades', 'oportunidades']);
  // A quien Landu dio acceso tras su solicitud ya se le preguntó cómo trabaja.
  assert.deepEqual(pantallasBienvenida({ ...proveedor, perfil }), ['habilidades', 'oportunidades']);
  assert.deepEqual(pantallasBienvenida({ ...proveedor, perfil: { ...perfil, habilidades: ['ERP'] } }), [
    'oportunidades',
  ]);
  // Quien solo propone ideas no puede tocar los datos de la empresa: no se le piden.
  assert.deepEqual(pantallasBienvenida({ ...cliente, papel: 'equipo' }), ['ideas']);
});

test('los primeros pasos dicen qué falta y desaparecen al terminarlos', () => {
  const hechos = (...a: Parameters<typeof primerosPasos>) =>
    primerosPasos(...a).map((p) => `${p.que}:${p.hecho ? 'sí' : 'no'}`);
  assert.deepEqual(hechos(cliente, NADA), ['empresa:no', 'reto:no', 'equipo:no']);
  assert.deepEqual(hechos({ ...cliente, datos }, { ...NADA, retos: 1 }), ['empresa:sí', 'reto:sí', 'equipo:no']);
  assert.deepEqual(hechos({ ...cliente, datos }, { ...NADA, retos: 1, hayEquipo: true }), []);
  assert.deepEqual(hechos({ ...proveedor, perfil }, NADA), ['perfil:no', 'caso:no', 'oportunidad:no']);
  const completo = { ...perfil, habilidades: ['ERP'], casos: [{ problema: 'Uno', solucion: 'Otra' }] };
  assert.deepEqual(hechos({ ...proveedor, perfil: completo }, NADA), ['perfil:sí', 'caso:sí', 'oportunidad:no']);
  assert.deepEqual(hechos({ ...proveedor, perfil: completo }, { ...NADA, oportunidades: 1 }), []);
  assert.deepEqual(hechos({ ...cliente, papel: 'equipo' }, NADA), []);
});

test('cada habilidad que se ofrece elegir encaja con alguna licitación', () => {
  const lista = TECNOLOGIAS.map((tecnologia) => ({ tecnologia, titulo: '' }) as ResumenLicitacion);
  for (const h of HABILIDADES_HABITUALES) assert.ok(licitacionesPara(lista, { habilidades: [h] }).length, h);
});
