import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { NOVEDADES, PedirPlanSchema } from '@landu/contracts';
import { createDbConnection } from '@landu/db';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import type { Aviso } from '../src/retos/correo';
import { AvisosService } from '../src/zona/avisos.service';

const CLAVE = 'clave-de-prueba-larga';
const peticion = (cambios: object = {}) => ({
  envioId: randomUUID(),
  plan: 'pedidos-por-correo',
  correo: 'ana@example.com',
  ...cambios,
});

test('un plan se pide con un correo de verdad, de la lista de planes', () => {
  assert.equal(PedirPlanSchema.safeParse(peticion()).success, true);
  for (const malo of [{ correo: 'ana' }, { plan: 'otro' }, { plan: 'toString' }])
    assert.equal(PedirPlanSchema.safeParse(peticion(malo)).success, false, JSON.stringify(malo));
});

test('los planes se envían por correo contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `planes_${Date.now()}`;
  const admin = createDbConnection(url);
  await admin.pool.query(`CREATE SCHEMA ${esquema}`);
  const conEsquema = new URL(url);
  conEsquema.searchParams.set('options', `-c search_path=${esquema}`);
  const config = RetosConfigSchema.parse({
    NODE_ENV: 'test',
    DATABASE_URL: conEsquema.toString(),
    CORS_ORIGIN: 'https://web.test',
    IP_HEADER: 'x-ip-prueba',
    PANEL_CLAVE: CLAVE,
  });
  const db = createDbConnection(config.DATABASE_URL);
  for (const m of fs.readdirSync(path.resolve('../../supabase/migrations')).filter((f) => f > '0003'))
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}`), 'utf8'));

  const enviados: Aviso[] = [];
  const app = await crearRetosApp(config, async (a) => void enviados.push(a));
  const sinCorreo = await crearRetosApp(config, null);
  const post = (ruta: string, payload: object, ip: string = randomUUID(), a = app) =>
    a.inject({ method: 'POST', url: ruta, payload, headers: { 'x-ip-prueba': ip } });
  const buzon = async () => {
    await app.get(AvisosService).terminar();
    return enviados.splice(0);
  };
  const secretoDe = (a: Aviso) => /web\.test\/plan#([\w-]+)/.exec(a.texto)![1]!;

  try {
    assert.equal((await post('/planes', peticion(), undefined, sinCorreo)).statusCode, 409);
    assert.equal((await db.pool.query('SELECT 1 FROM planes_pedidos')).rowCount, 0, 'sin correo no se guarda');

    const uno = peticion();
    for (let i = 0; i < 2; i += 1) assert.equal((await post('/planes', uno)).statusCode, 202);
    const [carta, ...otras] = await buzon();
    assert.deepEqual(otras, [], 'repetir el envío no manda otro');
    assert.equal(carta!.para, 'ana@example.com');
    assert.equal(carta!.asunto, 'Tu plan: Copiamos cada pedido del correo a nuestro programa');

    const entrar = await post('/panel/entrar', { clave: CLAVE });
    const interesados = (sesion?: string) =>
      app.inject({
        method: 'GET',
        url: '/panel/interesados',
        headers: sesion ? { authorization: `Bearer ${sesion}` } : {},
      });
    const { sesion } = entrar.json();
    assert.equal((await interesados()).statusCode, 401);
    assert.deepEqual((await interesados(sesion)).json(), [], 'pedirlo no da permiso');

    const enlace = secretoDe(carta!);
    const { rows } = await db.pool.query('SELECT * FROM planes_pedidos');
    assert.equal(JSON.stringify(rows).includes(enlace), false, 'el secreto no se guarda');
    assert.equal((await post('/planes/abrir', { enlace: 'x'.repeat(43) })).statusCode, 404);
    assert.equal((await post('/planes/abrir', {})).statusCode, 400);
    assert.deepEqual((await post('/planes/abrir', { enlace })).json(), {
      plan: 'pedidos-por-correo',
      novedades: false,
    });
    assert.deepEqual((await interesados(sesion)).json(), [], 'abrir el plan tampoco da permiso');
    const novedades = (quiere: unknown, con = enlace) => post('/planes/novedades', { enlace: con, quiere });
    assert.equal((await novedades('sí')).statusCode, 400);
    assert.equal((await novedades(true, 'x'.repeat(43))).statusCode, 404);
    assert.equal((await novedades(true)).json().novedades, true);
    const permiso = await db.pool.query('SELECT novedades_texto FROM planes_pedidos');
    assert.equal(permiso.rows[0].novedades_texto, NOVEDADES.version);
    const [quien] = (await interesados(sesion)).json();
    assert.equal(quien.correo, 'ana@example.com');

    // El permiso es de la dirección: dos planes, una persona y una sola baja.
    await post('/planes', peticion({ correo: 'Ana@example.com', plan: 'partes-de-trabajo' }));
    const segundo = secretoDe((await buzon())[0]!);
    assert.equal((await post('/planes/abrir', { enlace: segundo })).json().novedades, true);
    await novedades(true, segundo);
    assert.equal((await interesados(sesion)).json().length, 1);
    await novedades(false, segundo);
    assert.deepEqual((await interesados(sesion)).json(), []);
    assert.equal((await post('/planes/abrir', { enlace })).json().novedades, false);
    await db.pool.query("DELETE FROM planes_pedidos WHERE plan = 'partes-de-trabajo'");
    await novedades(true);

    await db.pool.query("UPDATE planes_pedidos SET novedades_at = now() - interval '13 months'");
    assert.deepEqual((await interesados(sesion)).json(), [], 'el permiso caduca');
    assert.equal((await novedades(false)).json().novedades, false);
    const baja = await db.pool.query('SELECT novedades_at, novedades_texto FROM planes_pedidos');
    assert.deepEqual(baja.rows, [{ novedades_at: null, novedades_texto: null }]);

    // Nadie puede llenar el buzón de otro: ni a la vez, ni con variantes de su dirección.
    const aLaVez = await Promise.all(
      Array.from({ length: 9 }, (_, n) => post('/planes', peticion({ correo: `ANA+${n}@example.com` }))),
    );
    assert.equal(aLaVez.filter((r) => r.statusCode === 202).length, 7, 'con el primero, ocho al día');
    assert.match(aLaVez.find((r) => r.statusCode === 409)!.json().message, /Prueba mañana/);
    assert.equal((await buzon()).length, 7);
    assert.equal((await post('/planes', uno)).statusCode, 202, 'repetir uno ya enviado no es un error');
    await db.pool.query(
      `INSERT INTO planes_pedidos (envio_id, correo, plan)
       SELECT gen_random_uuid(), 'x' || n || '@example.com', 'pedidos-por-correo' FROM generate_series(1, 200) n`,
    );
    assert.equal((await post('/planes', peticion({ correo: 'otra@example.com' }))).statusCode, 409);
    assert.deepEqual(await buzon(), [], 'ni usar Landu para escribir a mucha gente');

    await db.pool.query('DELETE FROM planes_pedidos');
    assert.equal((await db.pool.query('SELECT 1 FROM avisos')).rowCount, 0, 'al borrar no queda el aviso');

    const mismaIp: number[] = [];
    for (let i = 0; i < 11; i += 1) mismaIp.push((await post('/planes', {}, 'una')).statusCode);
    assert.deepEqual(mismaIp, [...Array<number>(10).fill(400), 429]);
  } finally {
    await app.close();
    await sinCorreo.close();
    await db.close();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.close();
  }
});
