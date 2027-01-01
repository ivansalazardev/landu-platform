import assert from 'node:assert/strict';
import test from 'node:test';
import { AyudaHojaSchema, type RetoPanel } from '@landu/contracts';
import { AYUDAS, ayudasPara, SIN_CONFIRMAR } from './ayudas';
import { PROVINCIAS } from './problemas';
import { ordenar, situacion } from './revision';

const fila = (id: string, cambios: Partial<RetoPanel>) =>
  ({
    id,
    recibidoAt: '2027-01-11T09:00:00Z',
    responderAntes: '2027-01-14T09:00:00Z',
    archivado: false,
    hojaEntregadaAt: null,
    ...cambios,
  }) as RetoPanel;

test('el plazo dura hasta el final del día', () => {
  const r = fila('a', {});
  assert.equal(situacion(r, new Date('2027-01-14T18:00:00')), 'pendiente');
  assert.equal(situacion(r, new Date('2027-01-15T08:00:00')), 'fuera_de_plazo');
});

test('primero lo que hay que responder y al final lo archivado', () => {
  const ahora = new Date('2027-01-15T10:00:00');
  const retos = [
    fila('archivado', { archivado: true }),
    fila('entregada', { hojaEntregadaAt: '2027-01-12T09:00:00Z' }),
    fila('con-tiempo', { responderAntes: '2027-01-18T09:00:00Z' }),
    fila('tarde', {}),
  ];
  assert.deepEqual(
    ordenar(retos, ahora).map((r) => r.id),
    ['tarde', 'con-tiempo', 'entregada', 'archivado'],
  );
});

test('las ayudas autonómicas solo salen en su territorio y mientras estén abiertas', () => {
  const nombres = (p: string, hoy = '2026-12-26') =>
    ayudasPara(p, 'industria', hoy)
      .map((a) => a.nombre)
      .join();
  assert.match(nombres('Bizkaia'), /BidaIA/);
  assert.doesNotMatch(nombres('Zaragoza'), /BidaIA/);
  assert.match(nombres('Zaragoza', '2027-01-15'), /PAIP/);
  assert.doesNotMatch(nombres('Zaragoza', '2027-01-16'), /PAIP/);
  assert.match(nombres('Sevilla'), /Bono IA/);
});

test('las ayudas solo para industria no se sugieren a otros sectores', () => {
  const nombres = (sector: string) =>
    ayudasPara('Bizkaia', sector, '2026-12-26')
      .map((a) => a.nombre)
      .join();
  assert.doesNotMatch(nombres('comercio'), /BidaIA/);
  assert.match(nombres('comercio'), /Bono IA/);
  assert.match(nombres(''), /BidaIA/);
});

test('las ayudas solo para comercio no se sugieren a la industria', () => {
  const nombres = (sector: string) =>
    ayudasPara('Badajoz', sector, '2026-12-31')
      .map((a) => a.nombre)
      .join();
  assert.match(nombres('comercio'), /comercio minorista/);
  assert.match(nombres(''), /comercio minorista/);
  assert.doesNotMatch(nombres('industria'), /comercio minorista/);
});

test('las que no se pueden pedir van al final y lo dicen al principio de la nota', () => {
  const lista = ayudasPara('Murcia', '', '2026-12-31');
  const avisos = lista.map((a) => a.aviso === 'cerrada');
  assert.ok(avisos.includes(true) && avisos.includes(false));
  assert.deepEqual(avisos, [...avisos].sort());
  for (const a of lista) assert.equal(a.nota.startsWith('Ahora no se puede pedir'), a.aviso === 'cerrada', a.nombre);
  assert.match(
    ayudasPara('Soria', '', '2026-12-31').find((a) => a.aviso === 'ya_pagado')!.nota,
    /^Solo para gastos hechos y pagados en 2026/,
  );
});

test('Andalucía, Asturias, Canarias, Extremadura, Murcia y Castilla y León tienen ayudas propias', () => {
  const propias = ['Sevilla', 'Asturias', 'Las Palmas', 'Cáceres', 'Murcia', 'Soria'];
  for (const p of propias) {
    const nacionales = ayudasPara('', '', '2026-12-31').length;
    assert.ok(ayudasPara(p, '', '2026-12-31').length > nacionales, p);
  }
});

test('cada ayuda es válida para la hoja y lleva la marca si no está confirmada', () => {
  for (const a of AYUDAS) {
    for (const p of a.provincias) assert.ok((PROVINCIAS as readonly string[]).includes(p), p);
    const dada = ayudasPara(a.provincias[0] ?? '', '', '2026-12-26').find((x) => x.nombre === a.nombre);
    assert.equal(AyudaHojaSchema.safeParse(dada).success, true, a.nombre);
    assert.equal(dada!.nota.includes(SIN_CONFIRMAR), !a.confirmada, a.nombre);
  }
});
