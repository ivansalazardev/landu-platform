import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abiertas, LICITACIONES, plazo } from './licitaciones';

test('una licitación deja de mostrarse al vencer su plazo', () => {
  const primera = (iso: string) => abiertas(new Date(iso))[0]?.organismo;
  assert.equal(primera('2027-01-15T12:59:00+01:00'), 'Autoridad Portuaria de Gijón');
  assert.equal(primera('2027-01-15T13:00:00+01:00'), 'Renfe Ingeniería y Mantenimiento');
  assert.equal(abiertas(new Date('2027-03-01')).length, 0);
});

test('cada licitación tiene enlace seguro único y plazo con zona horaria', () => {
  assert.equal(new Set(LICITACIONES.map((l) => l.enlace)).size, LICITACIONES.length);
  for (const l of LICITACIONES) {
    assert.match(l.enlace, /^https:\/\//);
    assert.match(l.cierra, /[+-]\d\d:\d\d$/);
  }
});

test('el plazo se escribe en hora peninsular', () => {
  assert.match(plazo('2027-01-15T12:00:00Z'), /15 de enero.*13:00/);
});
