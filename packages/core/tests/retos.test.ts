import assert from 'node:assert/strict';
import test from 'node:test';
import { calcularCosteAnual, leerNumero } from '../src/domains/retos/coste.js';
import { requisitosPendientes } from '../src/domains/retos/reto-real.js';

test('calcula el coste anual de cada problema con las cifras de la empresa', () => {
  assert.equal(
    calcularCosteAnual('produccion', { maquinas: 6, horasParadaSemana: 3, costeHora: 45 }),
    37260,
  );
  assert.equal(
    calcularCosteAnual('mantenimiento', { averiasMes: 4, horasPorAveria: 5, costeHora: 60 }),
    13200,
  );
  assert.equal(
    calcularCosteAnual('calidad', { piezasMes: 100, costePieza: 12, horasMes: 20, costeHoraPersona: 30 }),
    19800,
  );
  assert.equal(
    calcularCosteAnual('papeleo', { personas: 3, horasSemana: 5, costeHoraPersona: 28 }),
    19320,
  );
});

test('no inventa un coste si falta una cifra o no es válida', () => {
  assert.equal(calcularCosteAnual('produccion', { maquinas: 6, costeHora: 45 }), null);
  assert.equal(
    calcularCosteAnual('produccion', { maquinas: -1, horasParadaSemana: 3, costeHora: 45 }),
    null,
  );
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
    descripcion: 'Las prensas paran y nadie apunta el motivo.',
    costeAnualEur: 37260,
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
