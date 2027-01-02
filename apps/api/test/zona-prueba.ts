import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { CONDICIONES_VERSION, type PlataformaPanel } from '@landu/contracts';
import { createDbConnection } from '@landu/db';
import { crearRetosApp } from '../src/main-retos';
import { RetosConfigSchema } from '../src/retos/config';
import type { Aviso } from '../src/retos/correo';
import { ArchivosService } from '../src/zona/archivos.service';
import { AvisosService } from '../src/zona/avisos.service';
import { RegistroService } from '../src/zona/registro.service';
import { BorradoService } from '../src/zona/borrado.service';
import { GuardadasService } from '../src/zona/guardadas.service';

const CLAVE = 'clave-de-prueba-larga';
export type Metodo = 'GET' | 'HEAD' | 'POST' | 'PUT' | 'DELETE';

/** El servicio entero en un esquema propio de PostgreSQL, con un buzón que se puede leer. */
export async function abrirZona(url: string, nombre: string, variables: Record<string, string> = {}) {
  const esquema = `${nombre}_${Date.now()}`;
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
    ...variables,
  });
  const db = createDbConnection(config.DATABASE_URL);
  for (const m of fs.readdirSync(path.resolve('../../supabase/migrations')).filter((f) => f > '0003'))
    await db.pool.query(fs.readFileSync(path.resolve(`../../supabase/migrations/${m}`), 'utf8'));
  const buzon: Aviso[] = [];
  const app = await crearRetosApp(config, async (a) => void buzon.push(a));
  const avisos = app.get(AvisosService);

  const pide = async (
    method: Metodo,
    ruta: string,
    headers: Record<string, string> = {},
    payload?: object | string | Buffer | Readable,
  ) => {
    const r = await app.inject({ method, url: ruta, payload, headers: { 'x-ip-prueba': randomUUID(), ...headers } });
    const json = String(r.headers['content-type']).includes('json');
    return { estado: r.statusCode, cuerpo: json ? r.json() : r.body, cabeceras: r.headers, crudo: r.rawPayload };
  };
  const { sesion } = (await pide('POST', '/panel/entrar', {}, { clave: CLAVE })).cuerpo as { sesion: string };
  const landu = async (ruta: string, payload?: object) => {
    const r = await pide(
      payload ? 'POST' : 'GET',
      `/panel/plataforma${ruta}`,
      { authorization: `Bearer ${sesion}` },
      payload,
    );
    assert.ok(r.estado < 300, JSON.stringify(r.cuerpo));
    return r.cuerpo;
  };
  const entrarCon = async (enlace: string, acepta = true) => {
    const r = await pide('POST', '/zona/entrar', {}, { enlace });
    assert.equal(r.estado, 204);
    const cookie = String(r.cabeceras['set-cookie']).split(';')[0]!;
    if (acepta) {
      // Lo primero que hace cualquier responsable. El correo que lo confirma no cuenta en las demás pruebas.
      await pide('POST', '/zona/condiciones', { cookie }, { version: CONDICIONES_VERSION });
      await avisos.terminar();
      for (let i = buzon.length; i--;) if (buzon[i]!.asunto.startsWith('Has aceptado')) buzon.splice(i, 1);
    }
    return (method: Metodo, ruta: string, payload?: object, mas: Record<string, string> = {}) =>
      pide(method, `/zona${ruta}`, { cookie, ...mas }, payload);
  };
  return {
    db,
    registro: app.get(RegistroService),
    guardadas: app.get(GuardadasService),
    archivos: app.get(ArchivosService),
    borrado: app.get(BorradoService),
    /** La cabecera con la que entra Landu en su panel. */
    deLandu: { authorization: `Bearer ${sesion}` },
    pide,
    landu,
    entrarCon,
    enlaceDe: (a: Aviso) => /entrar#([\w-]{43})/.exec(a.texto)![1]!,
    /** La última carta que ha llegado a ese correo. Vacía el buzón. */
    async carta(correo: string) {
      await avisos.terminar();
      return buzon
        .splice(0)
        .filter((a) => a.para === correo)
        .at(-1);
    },
    /** Los correos enviados desde la última vez, enteros. */
    async cartas() {
      await avisos.terminar();
      return buzon.splice(0);
    },
    /** Lo mismo, como `destinatario: asunto`. */
    async llegan() {
      await avisos.terminar();
      return buzon
        .splice(0)
        .filter((a) => a.para)
        .map((a) => `${a.para}: ${a.asunto}`)
        .sort();
    },
    async empresa(nombreEmpresa: string, parte: 'cliente' | 'proveedor' = 'cliente') {
      const { empresas } = (await landu('/empresas', { nombre: nombreEmpresa, parte })) as PlataformaPanel;
      return empresas.find((e) => e.nombre === nombreEmpresa)!.id;
    },
    /** Con el acceso que da Landu. */
    async acceso(empresaId: string, persona: string, correo = '', acepta = true) {
      const { enlace } = (await landu(`/empresas/${empresaId}/accesos`, { persona, correo })) as { enlace: string };
      return entrarCon(enlace, acepta);
    },
    /** Pide el enlace con su correo y entra con lo que le llega. `null` si no le llega nada. */
    async entrar(correo: string, acepta = true) {
      await avisos.terminar();
      buzon.length = 0;
      await db.pool.query("UPDATE avisos SET creado_at = creado_at - interval '1 hour'");
      assert.equal((await pide('POST', '/zona/pedir-enlace', {}, { correo })).estado, 204);
      await avisos.terminar();
      const carta = buzon.splice(0).find((a) => a.para === correo.toLowerCase());
      return carta ? entrarCon(/entrar#([\w-]{43})/.exec(carta.texto)![1]!, acepta) : null;
    },
    async cerrar() {
      await app.close();
      await db.close();
      await admin.pool.query(`DROP SCHEMA ${esquema} CASCADE`);
      await admin.close();
    },
  };
}
