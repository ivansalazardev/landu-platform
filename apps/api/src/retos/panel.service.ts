import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { HojaEntregada, RetoPanel, RevisionReto } from '@landu/contracts';
import type { DbConnection } from '@landu/db';
import { fechaLimite } from './correo';
import { DB } from './retos.service';

export const PANEL_CLAVE = Symbol('PANEL_CLAVE');
const SESION_MS = 12 * 3600_000;

interface Fila {
  id: string;
  recibido_at: Date;
  datos: RetoPanel['reto'];
  revision: RevisionReto | null;
  archivado_at: Date | null;
  hoja_token: string | null;
  hoja_entregada_at: Date | null;
}
const COLUMNAS = 'id, recibido_at, datos, revision, archivado_at, hoja_token, hoja_entregada_at';

@Injectable()
export class PanelService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(PANEL_CLAVE) private readonly clave: string | null,
  ) {}

  /** La firma depende de la clave: al cambiarla se cierran todas las sesiones. */
  private firmar(texto: string): Buffer {
    return createHmac('sha256', this.clave!).update(texto).digest();
  }

  entrar(clave: unknown): string {
    if (!this.clave || typeof clave !== 'string') throw new UnauthorizedException();
    if (!timingSafeEqual(this.firmar(`clave:${clave}`), this.firmar(`clave:${this.clave}`))) {
      throw new UnauthorizedException();
    }
    const caduca = String(Date.now() + SESION_MS);
    return `${caduca}.${this.firmar(`sesion:${caduca}`).toString('base64url')}`;
  }

  comprobarSesion(cabecera: unknown): void {
    const m = typeof cabecera === 'string' ? /^Bearer (\d{13})\.([\w-]{43})$/.exec(cabecera) : null;
    if (!this.clave || !m) throw new UnauthorizedException();
    const firma = Buffer.from(m[2]!, 'base64url');
    if (!timingSafeEqual(firma, this.firmar(`sesion:${m[1]}`)) || Number(m[1]) < Date.now()) {
      throw new UnauthorizedException();
    }
  }

  async listar(): Promise<RetoPanel[]> {
    const { rows } = await this.db.pool.query<Fila>(
      `SELECT ${COLUMNAS} FROM retos_entrantes ORDER BY recibido_at DESC LIMIT 500`,
    );
    return rows.map(aPanel);
  }

  revisar(id: string, revision: RevisionReto): Promise<RetoPanel> {
    return this.actualizar('revision = $2, contacto_at = now()', id, JSON.stringify(revision));
  }

  archivar(id: string, archivado: boolean): Promise<RetoPanel> {
    return this.actualizar('archivado_at = CASE WHEN $2::boolean THEN now() END', id, archivado);
  }

  /** Entrega lo revisado. El enlace se conserva si la hoja se vuelve a entregar. */
  entregar(id: string, revision: RevisionReto): Promise<RetoPanel> {
    return this.actualizar(
      'revision = $2, hoja = $2, hoja_entregada_at = now(), contacto_at = now(), hoja_token = COALESCE(hoja_token, $3)',
      id,
      JSON.stringify(revision),
      randomBytes(24).toString('base64url'),
    );
  }

  async hoja(token: string): Promise<HojaEntregada> {
    const { rows } = await this.db.pool.query<{
      datos: RetoPanel['reto'];
      hoja: RevisionReto;
      hoja_entregada_at: Date;
    }>('SELECT datos, hoja, hoja_entregada_at FROM retos_entrantes WHERE hoja_token = $1', [token]);
    const fila = rows[0];
    if (!fila) throw new NotFoundException();
    return {
      empresa: fila.datos.empresa,
      problema: fila.datos.problema,
      entregadaAt: fila.hoja_entregada_at.toISOString(),
      revision: fila.hoja,
    };
  }

  private async actualizar(cambio: string, id: string, ...valores: unknown[]): Promise<RetoPanel> {
    const { rows } = await this.db.pool.query<Fila>(
      `UPDATE retos_entrantes SET ${cambio} WHERE id = $1 RETURNING ${COLUMNAS}`,
      [id, ...valores],
    );
    if (!rows[0]) throw new NotFoundException();
    return aPanel(rows[0]);
  }
}

function aPanel(f: Fila): RetoPanel {
  return {
    id: f.id,
    recibidoAt: f.recibido_at.toISOString(),
    responderAntes: fechaLimite(f.recibido_at).toISOString(),
    reto: f.datos,
    revision: f.revision,
    archivado: f.archivado_at !== null,
    hojaToken: f.hoja_token,
    hojaEntregadaAt: f.hoja_entregada_at?.toISOString() ?? null,
  };
}
