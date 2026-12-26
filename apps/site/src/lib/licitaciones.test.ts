import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  abiertas,
  filtrar,
  LICITACIONES,
  paraBuscadores,
  parecidas,
  parte,
  plazo,
  quedan,
  SIN_FILTRO,
} from './licitaciones';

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

test('cada ficha tiene dirección propia, texto de Landu y datos coherentes', () => {
  assert.equal(new Set(LICITACIONES.map((l) => l.ruta)).size, LICITACIONES.length);
  for (const l of LICITACIONES) {
    assert.match(l.ruta, /^[a-z0-9-]+-\d+$/);
    assert.ok(l.estimado >= l.importe, l.ruta);
    assert.ok(l.piden.length > 100 && l.complica.length > 60, l.ruta);
    if (l.criterios.length)
      assert.equal(
        l.criterios.reduce((s, [, n]) => s + n, 0),
        100,
        l.ruta,
      );
  }
});

test('el título y la descripción caben en un resultado de búsqueda y no se repiten', () => {
  const vistos = LICITACIONES.map(paraBuscadores);
  for (const { titulo, descripcion } of vistos) {
    assert.ok(titulo.length >= 15 && titulo.length <= 70, titulo);
    assert.ok(descripcion.length >= 70 && descripcion.length <= 200, `${descripcion.length} ${descripcion}`);
  }
  assert.equal(new Set(vistos.map((v) => v.titulo)).size, LICITACIONES.length);
});

test('los filtros se suman y las parecidas nunca son la misma ni están cerradas', () => {
  const hoy = '2026-12-26T12:00:00Z';
  const lista = abiertas(new Date(hoy));
  assert.equal(filtrar(lista, SIN_FILTRO, hoy).length, lista.length);
  const pocas = filtrar(lista, { ...SIN_FILTRO, tecnologia: 'Inteligencia artificial', importe: '100000' }, hoy);
  assert.equal(pocas.length, 2);
  assert.equal(filtrar(pocas, { ...SIN_FILTRO, zona: 'Asturias', dias: '30' }, hoy).length, 1);
  const tarde = new Date('2027-02-01T00:00:00Z');
  for (const l of LICITACIONES)
    assert.ok(parecidas(l, tarde).every((x) => x.ruta !== l.ruta && new Date(x.cierra) > tarde));
});
