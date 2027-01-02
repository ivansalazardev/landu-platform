import 'reflect-metadata';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import { Logger } from '@nestjs/common';
import type { Idea } from '@landu/core';
import { RetosConfigSchema } from '../src/retos/config';
import { Antivirus } from '../src/zona/antivirus';
import { abrirAntivirus, EICAR } from './antivirus-prueba';
import { docx } from './documentos-prueba';
import { abrirModelo } from './modelo-prueba';
import { abrirZona } from './zona-prueba';

test('en producción no se guardan ni se leen archivos sin antivirus', () => {
  const vale = (mas: object) =>
    RetosConfigSchema.safeParse({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://x',
      CORS_ORIGIN: 'https://web.test',
      ...mas,
    }).success;
  assert.equal(vale({}), true);
  assert.equal(vale({ ARCHIVOS_DIR: '/archivos' }), false);
  // El asistente lee documentos aunque no se guarden.
  assert.equal(vale({ ANTHROPIC_API_KEY: 'clave-inventada' }), false);
  assert.equal(vale({ ARCHIVOS_DIR: '/archivos', ANTIVIRUS_URL: '' }), false);
  assert.equal(vale({ ARCHIVOS_DIR: '/archivos', ANTIVIRUS_URL: 'https://antivirus:3310' }), false);
  assert.equal(vale({ ARCHIVOS_DIR: '/archivos', ANTIVIRUS_URL: 'tcp://antivirus' }), false);
  assert.equal(vale({ ARCHIVOS_DIR: '/archivos', ANTIVIRUS_URL: 'tcp://antivirus:3310' }), true);
  assert.equal(vale({ ARCHIVOS_CUBO: 'archivos', ARCHIVOS_REGION: 'eu-south-2' }), false);
});

test('se revisa todo el contenido y se avisa si el antivirus está sin actualizar', async (t) => {
  const falso = await abrirAntivirus();
  const errores = t.mock.method(Logger.prototype, 'error', () => undefined).mock;
  t.mock.method(Logger.prototype, 'warn', () => undefined);
  try {
    const a = new Antivirus(falso.url);
    // Un trozo vacío en medio no esconde lo que viene detrás.
    const partes = [Buffer.from('hola'), Buffer.alloc(0), Buffer.from(EICAR)];
    await assert.rejects(
      a.revisar(() => Readable.from(partes)),
      /algo peligroso/,
    );
    assert.equal(falso.recibidos[0]!.toString(), `hola${EICAR}`);
    const grande = Buffer.alloc(3 * 1024 * 1024, 7);
    await a.revisar(() => Readable.from([grande]));
    assert.ok(falso.recibidos[1]!.equals(grande));
    assert.equal(errores.callCount(), 0);

    // Si el archivo no se puede leer, no pasa por bueno.
    const roto = new Readable({ read: () => roto.destroy(new Error('disco')) });
    await assert.rejects(
      a.revisar(() => roto),
      /Ahora no podemos/,
    );
    for (const raro of ['', 'INSTREAM size limit exceeded. ERROR', 'stream: OK y algo más']) {
      falso.estado.contesta = raro;
      await assert.rejects(
        a.revisar(() => Readable.from([grande])),
        /Ahora no podemos/,
      );
    }
    falso.estado.contesta = null;
    // Contesta a la llamada y se queda callado.
    falso.estado.callado = true;
    await assert.rejects(
      a.revisar(() => Readable.from([grande]), 200),
      /Ahora no podemos/,
    );
    falso.estado.callado = false;

    falso.estado.firmas = new Date(Date.now() - 8 * 86_400_000);
    const antes = errores.callCount();
    const otro = new Antivirus(falso.url);
    await otro.revisar(() => Readable.from(['a']));
    for (let i = 0; i < 50 && errores.callCount() === antes; i++) await new Promise((r) => setTimeout(r, 20));
    assert.match(String(errores.calls.at(-1)!.arguments[0]), /sin actualizarse/);
  } finally {
    await falso.cerrar();
  }
});

test('un archivo peligroso no se guarda ni se lee', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) return t.skip('Sin DATABASE_URL');
  const falso = await abrirAntivirus();
  const modelo = await abrirModelo(() => ({ texto: 'Hola' }));
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'landu-antivirus-'));
  const z = await abrirZona(url, 'antivirus', {
    ARCHIVOS_DIR: carpeta,
    ANTIVIRUS_URL: falso.url,
    ANTHROPIC_API_KEY: 'clave-inventada',
    ASISTENTE_URL: modelo.url,
  });
  try {
    const ana = await z.acceso(await z.empresa('Conservas Ñora S.L.'), 'Ana Real', 'ana@nora.example');
    const manda = (ruta: string, nombre: string, contenido: Buffer) =>
      ana('POST', ruta, contenido, {
        'x-nombre': encodeURIComponent(nombre),
        'content-type': 'application/octet-stream',
      });
    const dice = (r: { cuerpo: unknown }) => String((r.cuerpo as { message: string }).message);
    const idea = (
      await ana('POST', '/ideas', {
        envioId: crypto.randomUUID(),
        titulo: 'Contar cajas',
        descripcion: 'Contamos las cajas a mano y siempre hay errores.',
        alcance: '',
        origen: 'zona',
        aceptar: false,
      })
    ).cuerpo as Idea;
    const ruta = `/ideas/${idea.id}/archivos`;

    assert.equal((await manda(ruta, 'bien.txt', Buffer.from('hola'))).estado, 201);
    for (const [contenido, motivo] of [
      [EICAR, /algo peligroso/],
      ['Heuristics.Encrypted.Zip', /contraseña/],
      ['Heuristics.Limits.Exceeded.MaxFiles', /dividirlo/],
    ] as const) {
      const r = await manda(ruta, 'mal.zip', Buffer.from(contenido));
      assert.equal(r.estado, 422);
      assert.match(dice(r), motivo);
      // A la persona no le sirve el nombre técnico.
      assert.doesNotMatch(dice(r), /Eicar|Heuristics/);
    }
    const leido = await manda('/asistente/leer', 'mal.txt', Buffer.from(EICAR));
    assert.equal(leido.estado, 422);
    assert.match(dice(leido), /algo peligroso/);
    assert.equal((await manda('/asistente/leer', 'bien.docx', docx('Cuarenta cajas'))).estado, 200);

    await falso.cerrar();
    for (const r of [
      await manda(ruta, 'b.txt', Buffer.from('b')),
      await manda('/asistente/leer', 'b.txt', Buffer.from('b')),
    ]) {
      assert.equal(r.estado, 409);
      assert.match(dice(r), /unos minutos/);
    }
    // Solo queda el bueno, en la idea y en el disco.
    const quedan = ((await ana('GET', `/ideas/${idea.id}`)).cuerpo as Idea).archivos;
    assert.deepEqual(
      quedan.map((a) => a.nombre),
      ['bien.txt'],
    );
    assert.deepEqual(fs.readdirSync(carpeta), [quedan[0]!.id]);
  } finally {
    await falso.cerrar();
    await z.cerrar();
    await modelo.cerrar();
    fs.rmSync(carpeta, { recursive: true, force: true });
  }
});
