import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componer, resumirLicitacion, SELECCION } from '@landu/core';
import { atrasada, filtrar, paraBuscadores, parte, plazo, quedan, siguenAbiertas, SIN_FILTRO } from './licitaciones';

const HOY = '2026-12-26T12:00:00Z';
const TODAS = SELECCION.map((s) => componer(s.ruta, null, s, new Date(HOY)));

test('el plazo se escribe en hora peninsular', () => {
  assert.match(plazo('2027-01-15T12:00:00Z'), /15 de enero.*13:00/);
  assert.equal(plazo(''), 'lo que diga el anuncio');
});

test('dice cuánto queda para presentar oferta', () => {
  const cierra = '2027-01-15T13:00:00+01:00';
  assert.equal(quedan(cierra, '2027-01-05T09:00:00+01:00'), 'Quedan 10 días');
  assert.equal(quedan(cierra, '2027-01-14T09:00:00+01:00'), 'Queda 1 día');
  assert.equal(quedan(cierra, '2027-01-15T09:00:00+01:00'), 'Cierra en menos de un día');
  assert.equal(parte(cierra, '2026-01-01'), 100);
});

test('una respuesta guardada hace días no enseña como abiertas las que ya han vencido', () => {
  const lista = TODAS.map(resumirLicitacion);
  assert.equal(siguenAbiertas(lista, new Date(HOY)).length, lista.length);
  assert.equal(siguenAbiertas(lista, new Date('2027-01-15T13:00:00+01:00')).length, lista.length - 1);
  assert.equal(siguenAbiertas(lista, new Date('2027-03-01')).length, 0);
});

test('avisa si la fuente lleva más de tres días sin leerse', () => {
  assert.equal(atrasada('2026-12-24T12:00:00Z', new Date(HOY)), false);
  assert.equal(atrasada('2026-12-23T11:00:00Z', new Date(HOY)), true);
});

test('el título y la descripción caben en un resultado de búsqueda y no se repiten', () => {
  const vistos = TODAS.map(paraBuscadores);
  for (const { titulo, descripcion } of vistos) {
    assert.ok(titulo.length >= 15 && titulo.length <= 70, titulo);
    assert.ok(descripcion.length >= 70 && descripcion.length <= 200, `${descripcion.length} ${descripcion}`);
  }
  assert.equal(new Set(vistos.map((v) => v.titulo)).size, TODAS.length);
});

test('los filtros se suman y se busca sin tildes ni orden', () => {
  const lista = TODAS.map(resumirLicitacion);
  assert.equal(filtrar(lista, SIN_FILTRO, HOY).length, lista.length);
  const pocas = filtrar(lista, { ...SIN_FILTRO, tecnologia: 'Inteligencia artificial', importe: '100000' }, HOY);
  assert.equal(pocas.length, 2);
  assert.equal(filtrar(pocas, { ...SIN_FILTRO, zona: 'Asturias', dias: '30' }, HOY).length, 1);
  const busca = (texto: string) => filtrar(lista, { ...SIN_FILTRO, texto }, HOY).map((l) => l.organismo);
  assert.deepEqual(busca('GIJON portuaria'), ['Autoridad Portuaria de Gijón']);
  assert.deepEqual(busca('no existe esto'), []);
  // Sin importe en el anuncio no se puede decir que quepa en un tope.
  const sinImporte = [{ ...lista[0]!, importe: null }];
  assert.equal(filtrar(sinImporte, { ...SIN_FILTRO, importe: '1000000' }, HOY).length, 0);
  assert.equal(filtrar(sinImporte, SIN_FILTRO, HOY).length, 1);
});
