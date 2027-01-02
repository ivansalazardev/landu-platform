import { createHash } from 'node:crypto';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CONDICIONES_VERSION, type ConexionZona, type SolicitudConexion, type Yo } from '@landu/contracts';
import type { Conexion, DbConnection } from '@landu/db';
import { z } from 'zod';
import { DB } from '../retos/retos.service';
import { huella, secreto } from '../zona/avisos.service';
import { DECLARADO } from '../zona/declarado';
import { CONEXION } from '../zona/marcas';
import { transaccion } from '../zona/transaccion';
import { vuelveBien, type LeerCliente } from './clientes';

export const LEER_CLIENTE = Symbol('LEER_CLIENTE');
export const PERMISO = 'ideas';
const MINUTO = 60_000;
const SOLICITUD_MS = 60 * MINUTO;
const CODIGO_MS = 5 * MINUTO;
export const ACCESO_MS = 60 * MINUTO;
const RENOVAR_MS = 90 * 24 * 60 * MINUTO;
/** Si la respuesta se pierde por el camino, quien renueva repite enseguida. Más tarde, es que alguien la ha copiado. */
const REPETIR = '30 seconds';

const Pide = z.object({
  response_type: z.literal('code'),
  code_challenge: z.string().regex(/^[\w-]{43}$/),
  code_challenge_method: z.literal('S256'),
  resource: z.string().optional(),
  scope: z.string().max(500).optional(),
});
interface Guardada {
  clienteId: string;
  nombre: string;
  vuelveA: string;
  estado: string | null;
  reto: string;
}
type DeCodigo = Pick<Guardada, 'clienteId' | 'vuelveA' | 'reto'>;
export interface Llaves {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token: string;
  scope: string;
}
/** Los fallos de OAuth viajan con estos nombres: los entiende el programa, no la persona. */
export class FalloOAuth extends Error {
  constructor(readonly codigo: 'invalid_request' | 'invalid_grant' | 'unsupported_grant_type' | 'invalid_target') {
    super(codigo);
  }
}

/**
 * Permite que una persona conecte su cuenta de Claude o ChatGPT con Landu (OAuth 2.1 con PKCE). La conexión actúa en
 * nombre de esa persona y solo alcanza a sus ideas.
 */
@Injectable()
export class ConexionService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(LEER_CLIENTE) private readonly leer: LeerCliente,
    /** La dirección del conector: `https://api…/mcp`. */
    @Inject(CONEXION) private readonly direccion: string | null,
  ) {}

  get recurso(): string {
    if (!this.direccion) throw new NotFoundException();
    return this.direccion;
  }
  get emisor(): string {
    return this.recurso.replace(/\/mcp$/, '');
  }

  /** Devuelve adónde mandar a la persona. `null`: no se puede volver con seguridad a quien lo pide. */
  async empezar(q: Record<string, unknown>): Promise<{ solicitud: string } | { volver: string } | null> {
    const { client_id: id, redirect_uri: vuelveA, state } = q;
    if (typeof id !== 'string' || typeof vuelveA !== 'string') return null;
    const cliente = await this.leer(id);
    if (!cliente || !vuelveBien(cliente, vuelveA)) return null;
    const estado = typeof state === 'string' && state.length <= 2000 ? state : null;
    const p = Pide.safeParse(q);
    if (!p.success || (state !== undefined && estado === null))
      return { volver: this.volver(vuelveA, estado, { error: 'invalid_request' }) };
    if (p.data.resource !== undefined && p.data.resource !== this.recurso)
      return { volver: this.volver(vuelveA, estado, { error: 'invalid_target' }) };
    const datos: Guardada = {
      clienteId: id,
      nombre: cliente.nombre,
      vuelveA,
      estado,
      reto: p.data.code_challenge,
    };
    const solicitud = secreto();
    await this.db.pool.query('DELETE FROM conexion_solicitudes WHERE caduca_at < now()');
    await this.db.pool.query('INSERT INTO conexion_solicitudes (huella, datos, caduca_at) VALUES ($1, $2, $3)', [
      huella(solicitud),
      datos,
      new Date(Date.now() + SOLICITUD_MS),
    ]);
    return { solicitud };
  }

  async solicitud(yo: Yo, s: string): Promise<SolicitudConexion> {
    this.conCorreo(yo);
    const { rows } = await this.db.pool.query<{ datos: Guardada }>(
      'SELECT datos FROM conexion_solicitudes WHERE huella = $1 AND caduca_at > now()',
      [huella(s)],
    );
    if (!rows[0]) throw new NotFoundException();
    const { nombre, vuelveA } = rows[0].datos;
    return { nombre, vuelveA: new URL(vuelveA).host, persona: yo.persona, empresa: yo.empresa };
  }

  /** La respuesta de la persona. Devuelve la dirección con la que vuelve a Claude o ChatGPT. */
  async decidir(yo: Yo, s: string, acepta: boolean): Promise<{ ir: string }> {
    const personaId = this.conCorreo(yo);
    return transaccion(this.db, async (c) => {
      const { rows } = await c.query<{ datos: Guardada }>(
        'DELETE FROM conexion_solicitudes WHERE huella = $1 AND caduca_at > now() RETURNING datos',
        [huella(s)],
      );
      const d = rows[0]?.datos;
      if (!d) throw new NotFoundException();
      if (!acepta) return { ir: this.volver(d.vuelveA, d.estado, { error: 'access_denied' }) };
      const nueva = await c.query<{ id: string }>(
        'INSERT INTO conexiones (persona_id, cliente_id, nombre) VALUES ($1, $2, $3) RETURNING id',
        [personaId, d.clienteId, d.nombre],
      );
      const codigo = secreto();
      const datos: DeCodigo = { clienteId: d.clienteId, vuelveA: d.vuelveA, reto: d.reto };
      await c.query('INSERT INTO conexion_codigos (huella, conexion_id, datos, caduca_at) VALUES ($1, $2, $3, $4)', [
        huella(codigo),
        nueva.rows[0]!.id,
        datos,
        new Date(Date.now() + CODIGO_MS),
      ]);
      return { ir: this.volver(d.vuelveA, d.estado, { code: codigo }) };
    });
  }

  private volver(a: string, estado: string | null, datos: Record<string, string>): string {
    const u = new URL(a);
    for (const [k, v] of Object.entries({ ...datos, ...(estado === null ? {} : { state: estado }), iss: this.emisor }))
      u.searchParams.set(k, v);
    return u.toString();
  }

  // ---------- Lo que piden Claude y ChatGPT ----------

  async llaves(cuerpo: unknown): Promise<Llaves> {
    const campos = z.record(z.string(), z.string().max(4000)).safeParse(cuerpo);
    if (!campos.success) throw new FalloOAuth('invalid_request');
    const p = campos.data;
    if (p.resource !== undefined && p.resource !== this.recurso) throw new FalloOAuth('invalid_target');
    const dan =
      p.grant_type === 'authorization_code'
        ? await transaccion(this.db, (c) => this.porCodigo(c, p))
        : p.grant_type === 'refresh_token'
          ? await transaccion(this.db, (c) => this.porRenovar(c, p))
          : null;
    if (p.grant_type !== 'authorization_code' && p.grant_type !== 'refresh_token')
      throw new FalloOAuth('unsupported_grant_type');
    // Fuera de la transacción: si alguien reutiliza un secreto, quitar la conexión no se puede deshacer con el error.
    if (!dan) throw new FalloOAuth('invalid_grant');
    return dan;
  }

  private async porCodigo(c: Conexion, p: Record<string, string>): Promise<Llaves | null> {
    const { rows } = await c.query<{ conexion_id: string; datos: DeCodigo; usado: boolean }>(
      `SELECT conexion_id, datos, usado_at IS NOT NULL AS usado FROM conexion_codigos
       WHERE huella = $1 AND caduca_at > now() FOR UPDATE`,
      [huella(p.code ?? '')],
    );
    const f = rows[0];
    if (!f) return null;
    if (f.usado) return this.quitarDel(c, f.conexion_id);
    const reto = createHash('sha256')
      .update(p.code_verifier ?? '')
      .digest('base64url');
    if (f.datos.clienteId !== p.client_id || f.datos.vuelveA !== p.redirect_uri || f.datos.reto !== reto) return null;
    await c.query('UPDATE conexion_codigos SET usado_at = now() WHERE huella = $1', [huella(p.code!)]);
    return this.dar(c, f.conexion_id);
  }

  private async porRenovar(c: Conexion, p: Record<string, string>): Promise<Llaves | null> {
    const { rows } = await c.query<{ conexion_id: string; cliente_id: string; usada: boolean; reciente: boolean }>(
      `SELECT l.conexion_id, x.cliente_id, l.usada_at IS NOT NULL AS usada,
         coalesce(l.usada_at > now() - interval '${REPETIR}', FALSE) AS reciente
       FROM conexion_llaves l JOIN conexiones x ON x.id = l.conexion_id JOIN personas p ON p.id = x.persona_id
       WHERE l.huella = $1 AND l.tipo = 'renovar' AND l.caduca_at > now() AND x.quitada_at IS NULL AND p.baja_at IS NULL
       FOR UPDATE OF l`,
      [huella(p.refresh_token ?? '')],
    );
    const f = rows[0];
    if (!f || f.cliente_id !== p.client_id) return null;
    if (f.usada && !f.reciente) return this.quitarDel(c, f.conexion_id);
    await c.query('UPDATE conexion_llaves SET usada_at = coalesce(usada_at, now()) WHERE huella = $1', [
      huella(p.refresh_token!),
    ]);
    return this.dar(c, f.conexion_id);
  }

  private async quitarDel(c: Conexion, id: string): Promise<null> {
    await c.query('UPDATE conexiones SET quitada_at = now() WHERE id = $1 AND quitada_at IS NULL', [id]);
    return null;
  }

  private async dar(c: Conexion, conexionId: string): Promise<Llaves> {
    const [acceso, renovar] = [secreto(), secreto()];
    await c.query('DELETE FROM conexion_llaves WHERE conexion_id = $1 AND caduca_at < now()', [conexionId]);
    await c.query(
      `INSERT INTO conexion_llaves (huella, conexion_id, tipo, caduca_at)
       VALUES ($1, $3, 'acceso', $4), ($2, $3, 'renovar', $5)`,
      [
        huella(acceso),
        huella(renovar),
        conexionId,
        new Date(Date.now() + ACCESO_MS),
        new Date(Date.now() + RENOVAR_MS),
      ],
    );
    return {
      access_token: acceso,
      token_type: 'Bearer',
      expires_in: ACCESO_MS / 1000,
      refresh_token: renovar,
      scope: PERMISO,
    };
  }

  /**
   * Quién hay detrás de una llave. Cada vez se mira si sigue en la empresa y con qué papel. Si su empresa no ha
   * aceptado las condiciones en vigor, tampoco vale: al volver a conectar, la web se las enseña.
   */
  async quien(llave: string | null): Promise<Yo | null> {
    if (!llave) return null;
    const { rows } = await this.db.pool.query<Yo & { conexion: string }>(
      `SELECT x.id AS conexion, e.id AS "empresaId", e.nombre AS empresa, e.parte, p.nombre AS persona,
         p.id AS "personaId", p.papel, ${DECLARADO}
       FROM conexion_llaves l JOIN conexiones x ON x.id = l.conexion_id JOIN personas p ON p.id = x.persona_id
         JOIN empresas e ON e.id = p.empresa_id
       WHERE l.huella = $1 AND l.tipo = 'acceso' AND l.caduca_at > now() AND x.quitada_at IS NULL AND p.baja_at IS NULL
         AND EXISTS (SELECT 1 FROM condiciones_aceptadas c WHERE c.empresa_id = e.id AND c.version = $2)`,
      [huella(llave), CONDICIONES_VERSION],
    );
    const f = rows[0];
    if (!f) return null;
    const { conexion, ...yo } = f;
    await this.db.pool.query('UPDATE conexiones SET usada_at = now() WHERE id = $1', [conexion]);
    return yo;
  }

  // ---------- Las conexiones de cada persona ----------

  async lista(yo: Yo): Promise<ConexionZona[]> {
    // Las que se aceptaron pero no llegaron a usarse no son conexiones.
    const { rows } = await this.db.pool.query<{ id: string; nombre: string; creada_at: Date; usada_at: Date | null }>(
      `SELECT id, nombre, creada_at, usada_at FROM conexiones x WHERE persona_id = $1 AND quitada_at IS NULL
         AND EXISTS (SELECT 1 FROM conexion_llaves l WHERE l.conexion_id = x.id AND l.caduca_at > now())
       ORDER BY creada_at DESC`,
      [yo.personaId],
    );
    return rows.map((x) => ({
      id: x.id,
      nombre: x.nombre,
      desde: x.creada_at.toISOString(),
      usadaAt: x.usada_at?.toISOString() ?? null,
    }));
  }

  async quitar(yo: Yo, id: string): Promise<ConexionZona[]> {
    const { rowCount } = await this.db.pool.query(
      'UPDATE conexiones SET quitada_at = now() WHERE id = $1 AND persona_id = $2 AND quitada_at IS NULL',
      [id, yo.personaId],
    );
    if (!rowCount) throw new NotFoundException();
    return this.lista(yo);
  }

  private conCorreo(yo: Yo): string {
    if (yo.parte !== 'cliente' || !yo.personaId) throw new NotFoundException();
    return yo.personaId;
  }
}
