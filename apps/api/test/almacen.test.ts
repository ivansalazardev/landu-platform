import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import test from 'node:test';
import type { Idea } from '@landu/core';
import { RetosConfigSchema } from '../src/retos/config';
import { abrirAntivirus, EICAR } from './antivirus-prueba';
import { abrirS3 } from './s3-prueba';
import { abrirZona } from './zona-prueba';

test('los archivos van a un cubo de la Unión Europea o a una carpeta, no a los dos', () => {
  const vale = (mas: object) =>
    RetosConfigSchema.safeParse({ DATABASE_URL: 'postgresql://x', CORS_ORIGIN: 'https://web.test', ...mas }).success;
  const cubo = { ARCHIVOS_CUBO: 'archivos', ARCHIVOS_REGION: 'eu-south-2' };
  assert.equal(vale(cubo), true);
  assert.equal(vale({ ARCHIVOS_CUBO: 'archivos' }), false);
  assert.equal(vale({ ARCHIVOS_REGION: 'eu-south-2' }), false);
  assert.equal(vale({ ...cubo, ARCHIVOS_DIR: '/archivos' }), false);
  // Londres y Zúrich empiezan por «eu» y no son de la Unión.
  for (const ARCHIVOS_REGION of ['us-east-1', 'eu-west-2', 'eu-central-2'])
    assert.equal(vale({ ...cubo, ARCHIVOS_REGION }), false, ARCHIVOS_REGION);
});

test('los archivos se guardan, se ven y se borran en S3', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) return t.skip('Sin DATABASE_URL');
  const s3 = await abrirS3();
  const antivirus = await abrirAntivirus();
  process.env.AWS_ACCESS_KEY_ID = 'inventada';
  process.env.AWS_SECRET_ACCESS_KEY = 'inventada';
  const z = await abrirZona(url, 'almacen', {
    ARCHIVOS_CUBO: 'archivos',
    ARCHIVOS_REGION: 'eu-south-2',
    ARCHIVOS_S3_URL: s3.url,
    ANTIVIRUS_URL: antivirus.url,
  });
  try {
    const ana = await z.acceso(await z.empresa('Conservas Ñora S.L.'), 'Ana Real', 'ana@nora.example');
    const nueva = { titulo: 'Contar cajas', descripcion: 'Contamos las cajas a mano y siempre hay errores.' };
    const { id } = (
      await ana('POST', '/ideas', { ...nueva, envioId: randomUUID(), alcance: '', origen: 'zona', aceptar: false })
    ).cuerpo as Idea;
    const ruta = `/ideas/${id}/archivos`;
    const sube = (nombre: string, contenido: Buffer) =>
      ana('POST', ruta, contenido, { 'x-nombre': nombre, 'content-type': 'application/octet-stream' });
    const dice = (r: { cuerpo: unknown }) => String((r.cuerpo as { message: string }).message);
    const lista = async () => ((await ana('GET', `/ideas/${id}`)).cuerpo as Idea).archivos;

    // Entero, también cuando no cabe en un solo trozo.
    const contenido = randomBytes(3 * 1024 * 1024 + 7);
    const video = ((await sube('linea.mp4', contenido)).cuerpo as Idea).archivos[0]!;
    assert.deepEqual([...s3.objetos.keys()], [`archivos/${video.id}`]);
    assert.ok(s3.objetos.get(`archivos/${video.id}`)!.equals(contenido));
    const visto = await ana('GET', `/archivos/${video.id}`);
    assert.equal(visto.estado, 200);
    assert.ok(visto.crudo.equals(contenido));
    const trozo = await ana('GET', `/archivos/${video.id}`, undefined, { range: 'bytes=5-9' });
    assert.equal(trozo.estado, 206);
    assert.ok(trozo.crudo.equals(contenido.subarray(5, 10)));

    // Hasta 50 MB un vídeo. Lo que no pasa no llega al cubo.
    s3.estado.pedidos.length = 0;
    const largo = await sube('largo.mp4', Buffer.alloc(50 * 1024 * 1024 + 1));
    assert.equal(largo.estado, 413);
    assert.match(dice(largo), /50 MB\. Recórtalo/);
    assert.equal((await sube('mal.zip', Buffer.from(EICAR))).estado, 422);
    assert.deepEqual(s3.estado.pedidos, []);

    // Si S3 falla, se dice, y la lista no promete lo que no hay.
    s3.estado.falla = 'PUT';
    const noGuarda = await sube('b.txt', Buffer.from('b'));
    assert.deepEqual([noGuarda.estado, /no podemos guardar/.test(dice(noGuarda))], [409, true]);
    s3.estado.falla = 'GET';
    const noAbre = await ana('GET', `/archivos/${video.id}`, undefined, { range: 'bytes=0-1' });
    assert.deepEqual([noAbre.estado, /no podemos abrir/.test(dice(noAbre))], [409, true]);
    assert.equal(noAbre.cabeceras['content-range'], undefined);
    assert.deepEqual(
      (await lista()).map((a) => a.id),
      [video.id],
    );
    s3.estado.falla = null;
    // Preguntar solo por las cabeceras no lo descarga.
    s3.estado.pedidos.length = 0;
    const cabeceras = await ana('HEAD', `/archivos/${video.id}`);
    assert.deepEqual([cabeceras.estado, cabeceras.cabeceras['content-length']], [200, String(contenido.length)]);
    assert.deepEqual(s3.estado.pedidos, []);

    // Si no se puede borrar, la persona deja de verlo y se vuelve a intentar.
    const pendientes = async () => (await z.db.pool.query('SELECT id FROM archivos_por_borrar')).rows.length;
    s3.estado.falla = 'DELETE';
    assert.equal((await ana('DELETE', `${ruta}/${video.id}`)).estado, 200);
    assert.deepEqual([(await lista()).length, s3.objetos.size, await pendientes()], [0, 1, 1]);
    assert.equal((await ana('GET', `/archivos/${video.id}`)).estado, 404);
    s3.estado.falla = null;
    await z.archivos.limpiar();
    assert.equal(s3.objetos.size, 1, 'lo reciente puede ser una subida que aún no ha terminado');
    const haceRato = "UPDATE archivos_por_borrar SET at = at - interval '2 hours'";
    await z.db.pool.query(haceRato);
    await z.archivos.limpiar();
    assert.deepEqual([s3.objetos.size, await pendientes()], [0, 0]);

    // Una subida que se cortó antes de apuntarse también se limpia; lo que está en una idea no se toca nunca.
    const bueno = ((await sube('bueno.txt', Buffer.from('b'))).cuerpo as Idea).archivos[0]!;
    assert.equal(await pendientes(), 0);
    const cortado = randomUUID();
    s3.objetos.set(`archivos/${cortado}`, Buffer.from('x'));
    await z.db.pool.query('INSERT INTO archivos_por_borrar (id) VALUES ($1), ($2)', [cortado, bueno.id]);
    await z.db.pool.query(haceRato);
    await z.archivos.limpiar();
    assert.deepEqual([...s3.objetos.keys()], [`archivos/${bueno.id}`]);
    await z.db.pool.query('DELETE FROM archivos_por_borrar');
    await ana('DELETE', `${ruta}/${bueno.id}`);

    // Mientras S3 no contesta, lo demás sigue.
    const lento = ((await sube('lento.txt', Buffer.from('l'))).cuerpo as Idea).archivos[0]!;
    s3.estado.callado = true;
    const borrando = ana('DELETE', `${ruta}/${lento.id}`);
    while (!s3.estado.pedidos.includes(`DELETE archivos/${lento.id}`)) await new Promise((r) => setTimeout(r, 10));
    const dicho = await ana('POST', `/ideas/${id}/mensajes`, { texto: 'Hola' });
    assert.equal(dicho.estado, 200);
    s3.estado.callado = false;
    s3.soltar();
    assert.equal((await borrando).estado, 200);

    // Si al final no se puede apuntar, tampoco se queda en el cubo.
    await z.db.pool.query('ALTER TABLE idea_archivos ADD CONSTRAINT nunca CHECK (bytes < 0) NOT VALID');
    assert.equal((await sube('c.txt', Buffer.from('c'))).estado, 500);
    assert.equal(s3.objetos.size, 0);
    // Ni nada en la carpeta donde espera al antivirus.
    assert.deepEqual(
      fs.readdirSync(os.tmpdir()).filter((n) => /^landu-[0-9a-f]{8}-/.test(n)),
      [],
    );
  } finally {
    await z.cerrar();
    await antivirus.cerrar();
    await s3.cerrar();
  }
});
