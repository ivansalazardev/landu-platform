import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HILOS, PUNTOS, trazarForma, type NombreForma } from './hilos';

test('todas las formas usan los mismos hilos y caben en la escena', () => {
  const formas: NombreForma[] = ['nudo', 'capas', 'superficie', 'nucleo', 'anillo', 'opciones', 'trenza', 'entregas'];
  for (const f of formas) {
    const d = trazarForma(f);
    assert.equal(d.length, HILOS * PUNTOS * 4);
    assert.ok(d.every((n) => Number.isFinite(n) && Math.abs(n) < 2), f);
  }
});
