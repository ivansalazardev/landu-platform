import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CONDICIONES_VERSION,
  type InicioZona,
  type PlataformaPanel,
  type ProyectoZona,
  type RelacionZona,
} from '@landu/contracts';
import type { Accion, Pago, Proyecto } from '@landu/core';
import { createDbConnection } from '@landu/db';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';

const CLAVE = 'clave-de-prueba-larga';
const NOTA = { plazos: 5, calidad: 4, trato: 5, respuesta: 5 };

test('la zona privada contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const esquema = `zona_${Date.now()}`;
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
  for (const m of [
    '0003_retos_entrantes',
    '0004_revision_de_retos',
    '0005_zona_privada',
    '0006_retos_y_propuestas',
    '0008_asistente',
    '0009_ideas_y_conexiones',
    '0010_de_la_idea_al_reto',
    '0011_buscar_a_una_persona',
    '0012_licitaciones_guardadas',
    '0014_confirmar_reto',
    '0016_condiciones_aceptadas',
    '0017_elegir_avisos',
    '0018_bienvenida',
    '0019_plazos',
    '0020_planes_por_correo',
    '0021_registro',
  ]) {
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}.sql`), 'utf8'));
  }
  const app = await crearRetosApp(config, null);

  type Metodo = 'GET' | 'POST' | 'PUT';
  const pide = async (method: Metodo, ruta: string, headers: Record<string, string> = {}, payload?: object) => {
    const r = await app.inject({ method, url: ruta, payload, headers: { 'x-ip-prueba': randomUUID(), ...headers } });
    return { estado: r.statusCode, cuerpo: r.body ? r.json() : null, cookie: String(r.headers['set-cookie'] ?? '') };
  };
  const { sesion } = (await pide('POST', '/panel/entrar', {}, { clave: CLAVE })).cuerpo as { sesion: string };
  const landu = (method: Metodo, ruta: string, payload?: object) =>
    pide(method, `/panel/plataforma${ruta}`, { authorization: `Bearer ${sesion}` }, payload);

  try {
    // Landu da de alta empresas, accesos y proyecto. Sin su sesión no se puede.
    for (const [m, r] of [
      ['GET', ''],
      ['POST', '/empresas'],
      ['POST', `/empresas/${randomUUID()}/accesos`],
      ['POST', '/proyectos'],
      ['POST', `/proyectos/${randomUUID()}/acciones`],
    ] as const)
      assert.equal((await pide(m, `/panel/plataforma${r}`, {}, m === 'GET' ? undefined : {})).estado, 401, r);
    const ids: Record<string, string> = {};
    for (const [nombre, parte] of [
      ['Cliente Uno', 'cliente'],
      ['Cliente Dos', 'cliente'],
      ['Equipo Uno', 'proveedor'],
    ]) {
      const r = await landu('POST', '/empresas', { nombre, parte });
      ids[nombre!] = (r.cuerpo as PlataformaPanel).empresas.find((e) => e.nombre === nombre)!.id;
    }
    assert.equal((await landu('POST', '/empresas', { nombre: 'X', parte: 'cliente' })).estado, 400);
    assert.equal((await landu('POST', `/empresas/${randomUUID()}/accesos`, { persona: 'Ana' })).estado, 404);

    const alta = {
      titulo: 'Lectura de pedidos',
      resumen: 'Copiamos pedidos a mano.',
      condiciones: 'Soporte de lunes a viernes.',
      clienteId: ids['Cliente Uno'],
      proveedorId: ids['Equipo Uno'],
      entregas: [
        { titulo: 'Prueba', importeCent: 600_000, vence: '2099-01-20', criterios: ['Lee el 90 %'] },
        { titulo: 'Puesta en marcha', importeCent: 900_050, vence: '2099-03-20', criterios: ['Funciona', 'Manual'] },
      ],
    };
    const id = ((await landu('POST', '/proyectos', alta)).cuerpo as { id: string }).id;
    const invertido = { ...alta, clienteId: ids['Equipo Uno'], proveedorId: ids['Cliente Uno'] };
    assert.equal((await landu('POST', '/proyectos', invertido)).estado, 400, 'los papeles no se cruzan');
    const desordenado = { ...alta, entregas: [...alta.entregas].reverse() };
    assert.equal((await landu('POST', '/proyectos', desordenado)).estado, 400);
    const negativo = { ...alta, entregas: [{ ...alta.entregas[0], importeCent: -1 }] };
    assert.equal((await landu('POST', '/proyectos', negativo)).estado, 400);
    for (const vence of ['2099-13-01', '', '20270-01-01']) {
      const mala = { ...alta, entregas: [{ ...alta.entregas[0], vence }] };
      assert.equal((await landu('POST', '/proyectos', mala)).estado, 400, vence);
    }
    const imposible = { ...alta, entregas: [{ ...alta.entregas[0], vence: '2099-02-31' }] };
    assert.equal((await landu('POST', '/proyectos', imposible)).estado, 400);

    // Entrar: el enlace sirve una vez, y la cookie no la puede leer la página.
    const enlaceDe = async (empresa: string) =>
      (
        (await landu('POST', `/empresas/${ids[empresa]}/accesos`, { persona: 'Ana Prueba' })).cuerpo as {
          enlace: string;
        }
      ).enlace;
    const entrar = async (empresa: string) => {
      const enlace = await enlaceDe(empresa);
      const r = await pide('POST', '/zona/entrar', {}, { enlace });
      assert.equal(r.estado, 204);
      assert.match(r.cookie, /HttpOnly; SameSite=Lax/);
      assert.equal((await pide('POST', '/zona/entrar', {}, { enlace })).estado, 401, 'el enlace ya está usado');
      const cookie = r.cookie.split(';')[0]!;
      await pide('POST', '/zona/condiciones', { cookie }, { version: CONDICIONES_VERSION });
      return (method: Metodo, ruta: string, payload?: object) => pide(method, `/zona${ruta}`, { cookie }, payload);
    };
    assert.equal((await pide('POST', '/zona/entrar', {}, { enlace: 'corto' })).estado, 400);
    assert.equal((await pide('POST', '/zona/entrar', {}, { enlace: 'a'.repeat(43) })).estado, 401);
    const caducado = await enlaceDe('Cliente Uno');
    await db.pool.query("UPDATE accesos SET caduca_at = now() - interval '1 minute' WHERE usado_at IS NULL");
    assert.equal((await pide('POST', '/zona/entrar', {}, { enlace: caducado })).estado, 401, 'el enlace caduca');
    const guardado = await db.pool.query('SELECT encode(enlace_hash, $1) AS h FROM accesos', ['escape']);
    assert.equal(JSON.stringify(guardado.rows).includes(caducado), false, 'solo se guarda la huella');

    const cliente = await entrar('Cliente Uno');
    const ajeno = await entrar('Cliente Dos');
    const proveedor = await entrar('Equipo Uno');

    // Sin sesión, nada. Con la de otra empresa, como si no existiera.
    const ruta = `/proyectos/${id}`;
    for (const r of ['/inicio', '/pagos', '/relaciones', ruta]) {
      assert.equal((await pide('GET', `/zona${r}`)).estado, 401, r);
      assert.equal((await pide('GET', `/zona${r}`, { cookie: `landu_zona=${'a'.repeat(43)}` })).estado, 401, r);
    }
    assert.equal((await pide('POST', `/zona${ruta}/acciones`, {}, {})).estado, 401);
    assert.equal((await ajeno('GET', ruta)).estado, 404);
    const aceptar = { version: 0, accion: { tipo: 'aceptar_acuerdo' } };
    assert.equal((await ajeno('POST', `${ruta}/acciones`, aceptar)).estado, 404);
    assert.deepEqual((await ajeno('GET', '/inicio')).cuerpo.proyectos, []);
    assert.equal((await ajeno('PUT', `/relaciones/${ids['Equipo Uno']}`, { confianza: true })).estado, 404);

    type Quien = typeof cliente;
    const hace = async (quien: Quien, accion: Accion | object, version?: number) => {
      const v = version ?? ((await quien('GET', ruta)).cuerpo as ProyectoZona).proyecto.version;
      return quien('POST', `${ruta}/acciones`, { version: v, accion });
    };
    const bien = async (quien: Quien, accion: Accion): Promise<ProyectoZona> => {
      const r = await hace(quien, accion);
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      return r.cuerpo as ProyectoZona;
    };

    await bien(cliente, { tipo: 'aceptar_acuerdo' });
    assert.equal((await hace(cliente, { tipo: 'aceptar_acuerdo' })).estado, 409);
    let z = await bien(proveedor, { tipo: 'aceptar_acuerdo' });
    const [e1, e2] = z.proyecto.entregas.map((e) => e.id) as [string, string];
    assert.equal(z.proyecto.firmas.cliente?.persona, 'Ana Prueba');

    // El navegador no puede inventarse importes, papeles ni acciones de Landu.
    const trampa = { tipo: 'enviar', entregaId: e1, evidencias: ['92 %'], importeCent: 1, de: 'cliente' };
    assert.equal((await hace(cliente, trampa)).estado, 409, 'el cliente no puede hacerse pasar por proveedor');
    assert.equal((await hace(proveedor, trampa)).estado, 200);
    assert.equal((await hace(cliente, { tipo: 'proponer', incidenciaId: e1, medida: 'x' })).estado, 400);
    assert.equal((await hace(cliente, { tipo: 'mensaje', texto: ' ' })).estado, 400);

    // Dos aprobaciones a la vez cuentan como una sola.
    const v = ((await cliente('GET', ruta)).cuerpo as ProyectoZona).proyecto.version;
    const dobles = await Promise.all([1, 2, 3].map(() => hace(cliente, { tipo: 'aprobar', entregaId: e1 }, v)));
    assert.deepEqual(dobles.map((r) => r.estado).sort(), [200, 409, 409]);
    const viejo = await hace(proveedor, { tipo: 'enviar', entregaId: e2, evidencias: ['Sí', 'Sí'] }, v);
    assert.equal(viejo.estado, 409);
    assert.match(viejo.cuerpo.message, /ha cambiado mientras/);
    const pagos = (await cliente('GET', '/pagos')).cuerpo as Pago[];
    assert.deepEqual(
      pagos.map((p) => [p.importeCent, p.estado]),
      [
        [900_050, 'en_curso'],
        [600_000, 'aprobada'],
      ],
    );

    // Una incidencia hasta la mediación.
    z = await bien(cliente, { tipo: 'abrir', motivo: 'fallo', entregaId: e2, urgente: true, texto: 'No lee nada' });
    const inc = z.proyecto.incidencias[0]!.id;
    assert.equal(((await proveedor('GET', '/inicio')).cuerpo as InicioZona).tareas[0]!.que, 'responder');
    await bien(proveedor, { tipo: 'responder', incidenciaId: inc, texto: 'Lo miramos' });
    await bien(cliente, { tipo: 'mediar', incidenciaId: inc, texto: 'Sigue igual' });
    const { mediaciones } = (await landu('GET', '')).cuerpo as PlataformaPanel;
    assert.equal(mediaciones[0]!.id, id);
    const propuesta = await landu('POST', `${ruta}/acciones`, {
      version: mediaciones[0]!.version,
      accion: { tipo: 'proponer', incidenciaId: inc, medida: 'Se arregla en 5 días' },
    });
    assert.equal((propuesta.cuerpo as Proyecto).incidencias[0]!.estado, 'propuesta');
    await bien(cliente, { tipo: 'contestar_medida', incidenciaId: inc, acepta: true });
    const espera = (await landu('GET', '')).cuerpo as PlataformaPanel;
    assert.equal(espera.mediaciones.length, 1, 'Landu la sigue viendo hasta que se cierra');
    z = await bien(proveedor, { tipo: 'contestar_medida', incidenciaId: inc, acepta: true });
    assert.equal(z.proyecto.incidencias[0]!.estado, 'resuelta');
    assert.equal(z.proyecto.mensajes.length, 6);

    // Terminar y valorar: la nota del otro no viaja hasta que están las dos.
    await bien(proveedor, { tipo: 'enviar', entregaId: e2, evidencias: ['Sí', 'Sí'] });
    await bien(cliente, { tipo: 'pedir_cambios', entregaId: e2, motivo: 'Falta el manual' });
    await bien(proveedor, { tipo: 'enviar', entregaId: e2, evidencias: ['Sí', 'Ahora sí'] });
    z = await bien(cliente, { tipo: 'aprobar', entregaId: e2 });
    assert.deepEqual(
      z.proyecto.entregas[1]!.envios.map((x) => [x.vuelta, x.motivo, x.revisadoPor]),
      [
        [1, 'Falta el manual', 'Ana Prueba'],
        [2, null, 'Ana Prueba'],
      ],
    );
    await bien(cliente, { tipo: 'valorar', puntos: NOTA, repetiria: true, comentario: 'Secreto de momento' });
    const espia = await proveedor('GET', ruta);
    assert.equal(espia.cuerpo.otraHaValorado, true);
    assert.equal(JSON.stringify(espia.cuerpo).includes('Secreto'), false);
    assert.equal(((await proveedor('GET', '/inicio')).cuerpo as InicioZona).reputacion.valoraciones, 0);
    const suya: Accion = {
      tipo: 'valorar',
      puntos: { explica: 5, revisa: 5, paga: 4 },
      repetiria: true,
      comentario: '',
    };
    z = await bien(proveedor, suya);
    assert.equal(z.proyecto.valoraciones.cliente?.comentario, 'Secreto de momento');
    const { reputacion } = (await proveedor('GET', '/inicio')).cuerpo as InicioZona;
    assert.deepEqual([reputacion.nota, reputacion.top, reputacion.mes.resueltas], [4.7, false, 1]);
    assert.equal(z.otra.nota, null, 'con una valoración, la nota no se enseña a los demás');

    // De confianza: solo con quien se ha trabajado.
    const confia = await cliente('PUT', `/relaciones/${ids['Equipo Uno']}`, { confianza: true });
    assert.equal((confia.cuerpo as RelacionZona[])[0]!.confianza, true);
    assert.equal((confia.cuerpo as RelacionZona[])[0]!.aprobadoCent, 1_500_050);
    const deja = await cliente('PUT', `/relaciones/${ids['Equipo Uno']}`, { confianza: false });
    assert.equal((deja.cuerpo as RelacionZona[])[0]!.confianza, false);

    // Escribir la dirección de otra forma no salta el límite de intentos.
    const intentos: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      const headers = { 'x-ip-prueba': 'insistente' };
      intentos.push((await pide('POST', '/panel/%65ntrar', headers, { clave: 'otra' })).estado);
    }
    assert.equal(intentos.at(-1), 429);
    // Tampoco inventarse por dónde ha pasado la petición: solo vale la última IP, la que añade el alojamiento.
    for (let i = 0; i < 11; i += 1) {
      const headers = { 'x-ip-prueba': `10.0.0.${i}, 203.0.113.7` };
      intentos.push((await pide('POST', '/panel/entrar', headers, { clave: 'otra' })).estado);
    }
    assert.equal(intentos.at(-1), 429);

    assert.equal((await cliente('POST', '/salir')).estado, 204);
    assert.equal((await cliente('GET', '/inicio')).estado, 401, 'al salir, la sesión deja de valer');
    await db.pool.query("UPDATE sesiones SET caduca_at = now() - interval '1 minute'");
    assert.equal((await proveedor('GET', '/inicio')).estado, 401, 'la sesión caduca');

    const sinProteger = await db.pool.query(
      "SELECT relname FROM pg_class WHERE relnamespace = $1::regnamespace AND relkind = 'r' AND NOT relrowsecurity",
      [esquema],
    );
    assert.deepEqual(sinProteger.rows, []);
  } finally {
    await app.close();
    await db.close();
    await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
    await admin.close();
  }
});
