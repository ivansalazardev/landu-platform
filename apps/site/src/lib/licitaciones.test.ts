import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abiertas, LICITACIONES, parte, plazo, quedan } from './licitaciones';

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

test('dice cuánto queda para presentar oferta', () => {
  const cierra = '2027-01-15T13:00:00+01:00';
  assert.equal(quedan(cierra, '2027-01-05T09:00:00+01:00'), 'Quedan 10 días');
  assert.equal(quedan(cierra, '2027-01-14T09:00:00+01:00'), 'Queda 1 día');
  assert.equal(quedan(cierra, '2027-01-15T09:00:00+01:00'), 'Cierra en menos de un día');
  assert.equal(parte(cierra, '2026-01-01'), 100);
});
