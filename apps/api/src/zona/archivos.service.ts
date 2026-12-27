import { randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream, type ReadStream } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ARCHIVOS, ARCHIVOS_POR_IDEA, extension, faltaEnArchivo, type Yo } from '@landu/contracts';
import type { Archivo } from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { agrupar } from './transaccion';

export const CARPETA_ARCHIVOS = Symbol('CARPETA_ARCHIVOS');
/** Lo que puede ocupar cada empresa. Evita que un solo cliente llene el disco de todos. */
export const BYTES_POR_EMPRESA = Symbol('BYTES_POR_EMPRESA');

const MARGEN = 20 * 1024 * 1024;
type Consulta = Pick<Conexion, 'query'>;
interface Fila {
  id: string;
  idea_id: string;
  entrante_id: string | null;
  reto_id: string | null;
  nombre: string;
  bytes: string;
  persona: string;
  at: Date;
  compartido: string | null;
}
const deFila = (f: Fila): Archivo => ({
  id: f.id,
  nombre: f.nombre,
  bytes: Number(f.bytes),
  persona: f.persona,
  at: f.at.toISOString(),
  compartido: f.compartido,
});
/** Lo que hace falta para mandarlo al navegador. */
export interface Abierto {
  nombre: string;
  bytes: number;
  leer(desde?: number, hasta?: number): ReadStream;
}

/** Guarda y lee los archivos. Quién puede verlos lo deciden `IdeasService` y `RetosZonaService` antes de llamar. */
@Injectable()
export class ArchivosService {
  private readonly log = new Logger('Archivos');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(CARPETA_ARCHIVOS) private readonly carpeta: string | null,
    @Inject(BYTES_POR_EMPRESA) private readonly tope: number,
  ) {}

  get encendido(): boolean {
    return this.carpeta !== null;
  }

  async deIdeas(c: Consulta, ids: string[]): Promise<(id: string) => Archivo[]> {
    const filas = ids.length ? await this.filas(c, 'a.idea_id = ANY($1)', [ids]) : [];
    const suyas = agrupar(filas, (f) => f.idea_id);
    return (id) => suyas(id).map(deFila);
  }

  /** Los que Landu ha dejado ver a los proveedores, con el nombre que les ha puesto. */
  async compartidos(retoId: string): Promise<Pick<Archivo, 'id' | 'nombre' | 'bytes'>[]> {
    const filas = await this.filas(this.db.pool, 'r.id = $1 AND a.compartido IS NOT NULL', [retoId]);
    return filas.map((f) => ({ id: f.id, nombre: f.compartido!, bytes: Number(f.bytes) }));
  }

  /** Landu solo ve los de ideas que se le han mandado. */
  async deLandu(): Promise<(Archivo & { entranteId: string; retoId: string | null })[]> {
    const filas = await this.filas(this.db.pool, 'i.entrante_id IS NOT NULL', []);
    return filas.map((f) => ({ ...deFila(f), entranteId: f.entrante_id!, retoId: f.reto_id }));
  }

  async dondeEsta(id: string): Promise<(Archivo & { ideaId: string; retoId: string | null }) | null> {
    const [f] = await this.filas(this.db.pool, 'a.id = $1', [id]);
    return f ? { ...deFila(f), ideaId: f.idea_id, retoId: f.reto_id } : null;
  }

  /**
   * Primero el contenido y después su fila: si se corta a medias, no queda nada apuntado. `comprobar` se vuelve a mirar
   * al final, con la idea bloqueada, porque subir un vídeo tarda.
   */
  async guardar(
    yo: Yo,
    ideaId: string,
    nombre: string,
    contenido: Readable,
    /** Lo que dice que ocupa. Sirve para no empezar; lo que cuenta es lo que llega. */
    anunciado: number,
    transaccion: (hacer: (c: Conexion) => Promise<void>) => Promise<void>,
  ): Promise<void> {
    const carpeta = this.carpeta;
    if (!carpeta) throw new NotFoundException();
    const falta = faltaEnArchivo(nombre, 1);
    if (falta) throw new BadRequestException(falta);
    const enorme = anunciado ? faltaEnArchivo(nombre, anunciado) : '';
    if (enorme) throw new PayloadTooLargeException(enorme);
    await this.cabe(this.db.pool, yo.empresaId, ideaId, anunciado);
    const id = randomUUID();
    const sitio = join(carpeta, id);
    let bytes = 0;
    // Lo que sobra se lee sin guardarlo: cortar a medias cerraría la conexión y la persona no sabría por qué ha fallado.
    const medir = new Transform({
      transform(trozo: Buffer, _, sigue) {
        bytes += trozo.length;
        const pasa = faltaEnArchivo(nombre, bytes);
        if (!pasa) sigue(null, trozo);
        else if (faltaEnArchivo(nombre, bytes - MARGEN)) sigue(new PayloadTooLargeException(pasa));
        else sigue();
      },
    });
    try {
      await mkdir(carpeta, { recursive: true });
      await pipeline(contenido, medir, createWriteStream(sitio, { flags: 'wx', mode: 0o600 }));
      if (!bytes) throw new BadRequestException(faltaEnArchivo(nombre, 0));
      if (faltaEnArchivo(nombre, bytes)) throw new PayloadTooLargeException(faltaEnArchivo(nombre, bytes));
      await transaccion(async (c) => {
        // De uno en uno por empresa: dos a la vez no se saltan los topes.
        await c.query('SELECT 1 FROM empresas WHERE id = $1 FOR UPDATE', [yo.empresaId]);
        await this.cabe(c, yo.empresaId, ideaId, bytes);
        await c.query(
          'INSERT INTO idea_archivos (id, idea_id, autor_id, persona, nombre, bytes) VALUES ($1, $2, $3, $4, $5, $6)',
          [id, ideaId, yo.personaId, yo.persona, nombre, bytes],
        );
      });
    } catch (e) {
      await this.borrar(id);
      throw e;
    }
  }

  private async cabe(c: Consulta, empresaId: string, ideaId: string, mas: number): Promise<void> {
    const { rows } = await c.query<{ n: number; total: string }>(
      `SELECT count(*) FILTER (WHERE a.idea_id = $2)::int AS n, coalesce(sum(a.bytes), 0) AS total
       FROM idea_archivos a JOIN ideas i ON i.id = a.idea_id WHERE i.empresa_id = $1`,
      [empresaId, ideaId],
    );
    if (rows[0]!.n >= ARCHIVOS_POR_IDEA)
      throw new ConflictException(`Una idea admite ${ARCHIVOS_POR_IDEA} archivos. Quita alguno para añadir otro.`);
    if (Number(rows[0]!.total) + mas > this.tope)
      throw new ConflictException('Tu empresa ha llenado su espacio para archivos. Quita alguno que ya no haga falta.');
  }

  /** La fila ya no está: si el contenido se queda, solo ocupa sitio. */
  async borrar(id: string): Promise<void> {
    await unlink(join(this.carpeta!, id)).catch((e: { code?: string }) => {
      if (e.code !== 'ENOENT') this.log.error(`No se ha podido borrar un archivo: ${e.code ?? 'error'}`);
    });
  }

  abrir(a: Pick<Archivo, 'id' | 'nombre' | 'bytes'>): Abierto {
    if (!this.carpeta) throw new NotFoundException();
    const sitio = join(this.carpeta, a.id);
    return { nombre: a.nombre, bytes: a.bytes, leer: (start, end) => createReadStream(sitio, { start, end }) };
  }

  private async filas(c: Consulta, filtro: string, valores: unknown[]): Promise<Fila[]> {
    const { rows } = await c.query<Fila>(
      `SELECT a.*, i.entrante_id, r.id AS reto_id FROM idea_archivos a JOIN ideas i ON i.id = a.idea_id
         LEFT JOIN retos r ON r.entrante_id = i.entrante_id WHERE ${filtro} ORDER BY a.orden`,
      valores,
    );
    return rows;
  }
}

interface Respuesta {
  header(n: string, v: string | number): unknown;
  status(n: number): unknown;
  send(cuerpo?: unknown): unknown;
}
/**
 * Solo lo que un navegador puede enseñar sin ejecutar nada se abre en la página; lo demás se descarga. `rango` permite
 * avanzar en un vídeo, y Safari lo exige para reproducirlo.
 */
export function mandar(res: Respuesta, a: Abierto, rango?: string): void {
  const { tipo, seVe } = ARCHIVOS[extension(a.nombre)] ?? { tipo: 'application/octet-stream' };
  const pedido = /^bytes=(\d*)-(\d*)$/.exec(rango ?? '');
  const ultimo = a.bytes - 1;
  let [desde, hasta] = [0, ultimo];
  if (pedido && (pedido[1] || pedido[2])) {
    if (pedido[1]) [desde, hasta] = [Number(pedido[1]), pedido[2] ? Math.min(Number(pedido[2]), ultimo) : ultimo];
    else desde = Math.max(0, a.bytes - Number(pedido[2]));
    if (desde > hasta) {
      res.status(416);
      res.header('Content-Range', `bytes */${a.bytes}`);
      res.send();
      return;
    }
    res.status(206);
    res.header('Content-Range', `bytes ${desde}-${hasta}/${a.bytes}`);
  }
  res.header('Accept-Ranges', 'bytes');
  res.header('Content-Type', tipo);
  res.header('Content-Length', hasta - desde + 1);
  res.header(
    'Content-Disposition',
    // `encodeURIComponent` deja sin tocar algunos que en esta cabecera tienen significado.
    `${seVe ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(a.nombre).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
  );
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('Content-Security-Policy', "default-src 'none'; sandbox");
  res.header('Cache-Control', 'private, no-store');
  res.send(a.leer(desde, hasta));
}
