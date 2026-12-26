import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createDbConnection } from '@landu/db';
import type { RetoEntrante, RetoPanel, RevisionReto } from '@landu/contracts';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import { redactarAviso, type Aviso } from '../src/retos/correo';
import { RetosService } from '../src/retos/retos.service';

const CLAVE = 'clave-de-prueba-larga';

const reto = (cambios: Partial<RetoEntrante> = {}): RetoEntrante => ({
  envioId: randomUUID(),
  problema: 'tareas',
  descripcion: 'Los pedidos llegan por correo y se copian a mano.',
  intentos: '',
  cifras: { personas: 4, horasSemana: 8, costeHoraPersona: 24 },
  costeAnualEur: 35328,
  quienDecide: 'Gerencia',
  presupuesto: '15_40',
  fechaDecision: '',
  provincia: 'Gipuzkoa',
  sector: 'logistica',
  plantilla: '50_249',
  yaComprometido: 'no',
  nombre: 'Ana',
  empresa: 'Prueba SL',
  email: 'ana@example.com',
  telefono: '',
  aceptaContacto: true,
  ...cambios,
});

test('el servicio no arranca sin base de datos ni con el correo a medias', () => {
  const base = { DATABASE_URL: 'postgresql://x', CORS_ORIGIN: 'https://web.test' };
  assert.equal(RetosConfigSchema.safeParse(base).success, true);
  assert.equal(RetosConfigSchema.safeParse({ CORS_ORIGIN: 'https://web.test' }).success, false);
  assert.equal(
    RetosConfigSchema.safeParse({ ...base, SMTP_URL: 'smtp://correo.test' }).success,
    false,
  );
});

test('el aviso lleva el plazo de 3 días laborables y lo que falta', () => {
  // Jueves: el tercer día laborable es el martes siguiente.
  const aviso = redactarAviso(reto(), new Date('2027-01-14T10:00:00Z'));
  assert.equal(aviso.asunto, 'Nuevo reto: Prueba SL');
  assert.match(aviso.texto, /19 de enero de 2027/);
  assert.match(aviso.texto, /Presupuesto: entre 15.000 y 40.000 €/);
  assert.match(aviso.texto, /Tipo de reto: Tareas a mano/);
  assert.match(aviso.texto, /Sector: logística y transporte/);
  assert.match(aviso.texto, /Falta para pedir ofertas: fecha/);
  assert.equal(aviso.responderA.address, 'ana@example.com');
});

test('recibe, guarda y avisa contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `retos_${Date.now()}`;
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
  for (const m of ['0003_retos_entrantes', '0004_revision_de_retos']) {
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}.sql`), 'utf8'));
  }

  let correoCaido = true;
  const enviados: Aviso[] = [];
  const app = await crearRetosApp(config, async (a) => {
    if (correoCaido) throw new Error('correo caído');
    enviados.push(a);
  });
  const enviar = (payload: unknown, ip = randomUUID()) =>
    app.inject({ method: 'POST', url: '/retos', payload: payload as object, headers: { 'x-ip-prueba': ip } });

  try {
    const primero = reto({ costeAnualEur: 1, cifras: { ...reto().cifras, inventada: 9 } });
    assert.equal((await enviar(primero)).statusCode, 201);
    assert.equal((await enviar(primero)).statusCode, 201);
    const { rows } = await db.pool.query('SELECT datos, aviso_enviado_at FROM retos_entrantes');
    assert.equal(rows.length, 1, 'repetir el envío no duplica');
    assert.equal(rows[0].datos.costeAnualEur, 35328, 'el coste lo calcula el servidor');
    assert.equal('inventada' in rows[0].datos.cifras, false);
    assert.equal(rows[0].aviso_enviado_at, null, 'con el correo caído queda pendiente');

    correoCaido = false;
    const servicio = app.get(RetosService);
    // El aviso en segundo plano de los envíos anteriores puede seguir en marcha: se insiste.
    for (let i = 0; i < 50 && enviados.length === 0; i += 1) {
      await Promise.all([servicio.avisarPendientes(), servicio.avisarPendientes()]);
      await new Promise((r) => setTimeout(r, 20));
    }
    await servicio.avisarPendientes();
    assert.equal(enviados.length, 1, 'se reintenta y se avisa una sola vez');

    assert.equal((await enviar(reto({ email: 'no-es-un-correo' }))).statusCode, 400);
    assert.equal((await enviar({ ...reto(), aceptaContacto: false })).statusCode, 400);

    // Panel: sin sesión válida no se ve ni se cambia nada.
    const panel = (method: 'GET' | 'PUT' | 'POST', url: string, sesion?: string, payload?: object) =>
      app.inject({ method, url, payload, headers: sesion ? { authorization: `Bearer ${sesion}` } : {} });
    const caducada = `${Date.now() - 1000}.${'a'.repeat(43)}`;
    for (const mala of [undefined, 'x', caducada]) {
      assert.equal((await panel('GET', '/panel/retos', mala)).statusCode, 401);
    }
    assert.equal((await panel('POST', '/panel/entrar', undefined, { clave: 'otra' })).statusCode, 401);
    const { sesion } = (await panel('POST', '/panel/entrar', undefined, { clave: CLAVE })).json();
    const alterada = sesion.replace(/^\d{13}/, String(Date.now() + 9e8));
    assert.equal((await panel('GET', '/panel/retos', alterada)).statusCode, 401);
    const [fila] = (await panel('GET', '/panel/retos', sesion)).json() as RetoPanel[];
    assert.equal(fila!.reto.empresa, 'Prueba SL');

    const revision: RevisionReto = {
      descripcion: 'Texto revisado.',
      cifras: { personas: 3, horasSemana: 8, costeHoraPersona: 24 },
      quienDecide: 'Gerencia',
      presupuesto: '15_40',
      fechaDecision: 'menos_3',
      soluciones: ['Lectura automática'],
      preguntas: [],
      ayudas: [],
      comentario: '',
    };
    const base = `/panel/retos/${fila!.id}`;
    assert.equal((await panel('PUT', `${base}/revision`, undefined, revision)).statusCode, 401);
    assert.equal((await panel('POST', `${base}/hoja`, undefined, revision)).statusCode, 401);
    const conEnlace = (enlace: string) => ({
      ...revision,
      ayudas: [{ nombre: 'Ayuda', nota: '', enlace, comprobada: '2026-12-26' }],
    });
    const peligrosa = await panel('PUT', `${base}/revision`, sesion, conEnlace('javascript:alert(1)'));
    assert.equal(peligrosa.statusCode, 400);

    const entregada = (await panel('POST', `${base}/hoja`, sesion, revision)).json() as RetoPanel;
    await panel('PUT', `${base}/revision`, sesion, { ...revision, descripcion: 'A medias' });
    const cliente = await panel('GET', `/hojas/${entregada.hojaToken}`);
    assert.equal(cliente.json().revision.descripcion, 'Texto revisado.', 'no ve cambios sin entregar');
    assert.equal(cliente.body.includes('ana@example.com'), false, 'no lleva datos de contacto');
    assert.equal((await panel('GET', '/hojas/inventado')).statusCode, 404);
    const otra = (await panel('POST', `${base}/hoja`, sesion, revision)).json() as RetoPanel;
    assert.equal(otra.hojaToken, entregada.hojaToken, 'el enlace no cambia');
    const archivado = await panel('PUT', `${base}/archivado`, sesion, { archivado: true });
    assert.equal(archivado.json().archivado, true);

    const mismaIp: number[] = [];
    for (let i = 0; i < 11; i += 1) mismaIp.push((await enviar({}, 'una')).statusCode);
    assert.deepEqual(mismaIp, [...Array<number>(10).fill(400), 429]);
    assert.equal((await app.inject({ method: 'GET', url: '/supply/founding-partners' })).statusCode, 404);
  } finally {
    await app.close();
    await db.close();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.close();
  }
});
