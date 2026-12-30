import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularCosteAnual, leerNumero, TIPOS_RETO } from '../src/domains/retos/coste.js';
import { requisitosPendientes } from '../src/domains/retos/reto-real.js';

test('calcula el coste anual de cada tipo de reto con las cifras de la empresa', () => {
  const casos = [
    ['tareas', { personas: 4, horasSemana: 8, costeHoraPersona: 24 }, 35328],
    ['ventas', { ventasPerdidasMes: 5, margenVenta: 300 }, 16500],
    ['paradas', { paradasMes: 4, horasPorParada: 5, costeHora: 60 }, 13200],
    ['errores', { erroresMes: 100, costeError: 12, horasMes: 20, costeHoraPersona: 30 }, 19800],
    ['datos', { personas: 3, horasSemana: 5, costeHoraPersona: 28 }, 19320],
    ['otro', { horasMes: 40, costeHoraPersona: 25, otrosGastosMes: 500 }, 16500],
  ] as const;
  for (const [tipo, cifras, esperado] of casos) assert.equal(calcularCosteAnual(tipo, cifras), esperado, tipo);
  assert.deepEqual(
    casos.map(([t]) => t),
    [...TIPOS_RETO],
  );
});

test('no inventa un coste si falta una cifra o no es válida', () => {
  assert.equal(calcularCosteAnual('tareas', { personas: 6, costeHoraPersona: 45 }), null);
  assert.equal(calcularCosteAnual('ventas', { ventasPerdidasMes: -1, margenVenta: 45 }), null);
});

test('lee números escritos a la española', () => {
  assert.equal(leerNumero('1.250,5'), 1250.5);
  assert.equal(leerNumero('1.500'), 1500);
  assert.equal(leerNumero('2,5'), 2.5);
  assert.equal(leerNumero('2.5'), 2.5);
  assert.equal(leerNumero('45 €'), 45);
  assert.equal(leerNumero(''), null);
  assert.equal(leerNumero('unas 3'), null);
  assert.equal(leerNumero('-4'), null);
});

test('un reto no está listo para proveedores hasta tener las cinco cosas', () => {
  const base = {
    descripcion: 'Los pedidos llegan por correo y se copian a mano.',
    costeAnualEur: 35328,
    quienDecide: 'Gerencia',
    presupuesto: '15_40',
    fechaDecision: 'menos_3',
  };
  assert.deepEqual(requisitosPendientes(base), []);
  assert.deepEqual(
    requisitosPendientes({
      ...base,
      costeAnualEur: null,
      presupuesto: 'no_se',
      fechaDecision: 'sin_fecha',
    }),
    ['coste', 'presupuesto', 'fecha'],
  );
});
