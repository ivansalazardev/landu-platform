import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Criterios } from '@landu/core';
import { condicionesEnLinea } from './zona-textos';

const abierto = {
  solucion: 'cualquiera',
  ambito: 'cualquiera',
  provincias: [],
  trabajo: 'cualquiera',
  tipo: 'cualquiera',
  experiencia: 'cualquiera',
  inicio: 'cualquiera',
} as unknown as Criterios;

test('las condiciones en una línea conservan las mayúsculas de España y de las provincias', () => {
  assert.equal(condicionesEnLinea({ ...abierto, ambito: 'nacional' }), 'Proveedores: de toda España');
  assert.equal(
    condicionesEnLinea({ ...abierto, ambito: 'zona', provincias: ['Bizkaia', 'La Rioja'], tipo: 'freelance' }),
    'Proveedores: Bizkaia, La Rioja. Perfil: freelance',
  );
});
