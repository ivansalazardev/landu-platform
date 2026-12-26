import assert from 'node:assert/strict';
import test from 'node:test';
import type { RetoPanel } from '@landu/contracts';
import { ayudasPara } from './ayudas';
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

test('las ayudas autonómicas solo salen en su territorio', () => {
  const nombres = (p: string) => ayudasPara(p).map((a) => a.nombre);
  assert.ok(nombres('Bizkaia').includes('BidaIA (SPRI)'));
  assert.ok(!nombres('Zaragoza').includes('BidaIA (SPRI)'));
  assert.ok(nombres('Zaragoza').includes('Bono IA (Estado)'));
});
