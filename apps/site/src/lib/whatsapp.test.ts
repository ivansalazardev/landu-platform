import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enlaceWhatsapp } from './whatsapp';

test('el mismo número escrito de varias formas lleva al mismo sitio', () => {
  for (const n of ['600 000 000', '+34 600 00 00 00', '0034600000000', '34600000000', '(+34) 600-000-000'])
    assert.match(enlaceWhatsapp(n) ?? '', /^https:\/\/wa\.me\/34600000000\?text=Hola/, n);
});

test('un número de otro país se respeta', () => {
  assert.match(enlaceWhatsapp('+351 900 000 000') ?? '', /^https:\/\/wa\.me\/351900000000\?/);
});

test('sin número no hay enlace', () => {
  for (const n of [undefined, '', '  ']) assert.equal(enlaceWhatsapp(n), null);
});

test('un número mal escrito se avisa, sin repetirlo', () => {
  for (const n of ['60000', '600 000 00a', '+34 600 000 00', '+34 600 000 0000', '+34 600 000 000 000 000'])
    assert.throws(
      () => enlaceWhatsapp(n),
      (e: Error) => !e.message.includes(n),
    );
});
