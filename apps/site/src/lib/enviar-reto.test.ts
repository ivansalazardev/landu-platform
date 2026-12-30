import assert from 'node:assert/strict';
import test from 'node:test';
import type { RetoEntrante } from '@landu/contracts';
import { enviarReto } from './enviar-reto';

const reto = { empresa: 'Prueba' } as RetoEntrante;
const responde = (status: number) => (async () => new Response(null, { status })) as typeof fetch;

test('sin API configurada no da el reto por enviado', async () => {
  assert.equal(await enviarReto(reto, undefined, responde(200)), 'sin_conexion');
  assert.equal(await enviarReto(reto, '', responde(200)), 'sin_conexion');
});

test('solo se da por enviado si la API lo acepta', async () => {
  assert.equal(await enviarReto(reto, 'https://api.test/', responde(201)), 'enviado');
  assert.equal(await enviarReto(reto, 'https://api.test', responde(500)), 'error');
  const sinRed = (async () => {
    throw new Error('sin red');
  }) as unknown as typeof fetch;
  assert.equal(await enviarReto(reto, 'https://api.test', sinRed), 'error');
});
