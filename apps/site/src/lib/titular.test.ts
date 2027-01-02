import assert from 'node:assert/strict';
import test from 'node:test';
import { titularDe } from './titular';

test('un dato del titular que falta se dice, y el teléfono es opcional', () => {
  const t = titularDe({ TITULAR_NOMBRE: 'Titular de Prueba', TITULAR_NIF: ' ', TITULAR_TELEFONO: '' });
  assert.equal(t.nombre, 'Titular de Prueba');
  assert.match(t.nif, /pendiente/);
  assert.match(t.domicilio, /pendiente/);
  assert.equal(t.telefono, '');
});
