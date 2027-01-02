import { randomUUID } from 'node:crypto';
import { open, unlink, type FileHandle } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable, Transform } from 'node:stream';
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
import { ALMACEN, type Almacen } from './almacen';
import { Antivirus } from './antivirus';
import { agrupar } from './transaccion';

/** Lo que puede ocupar cada empresa. Evita que un solo cliente dispare lo que cuestan los de todos. */
export const BYTES_POR_EMPRESA = Symbol('BYTES_POR_EMPRESA');

const MARGEN = 20 * 1024 * 1024;
const TROZO = 64 * 1024;
/** Subidas a la vez de una misma empresa. */
const A_LA_VEZ = 5;
const topeDe = (nombre: string) => ARCHIVOS[extension(nombre)]!.tope;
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
  leer(desde: number, hasta: number): Promise<Readable>;
}

/** Guarda y lee los archivos. Quién puede verlos lo deciden `IdeasService` y `RetosZonaService` antes de llamar. */
@Injectable()
export class ArchivosService {
  private readonly log = new Logger('Archivos');
  /** Bytes que están llegando de cada empresa: todavía no están en la base de datos y ya ocupan. */
  private readonly llegando = new Map<string, number[]>();

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ALMACEN) private readonly almacen: Almacen | null,
    @Inject(BYTES_POR_EMPRESA) private readonly tope: number,
    @Inject(Antivirus) private readonly antivirus: Antivirus,
  ) {}

  get encendido(): boolean {
    return this.almacen !== null;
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
    const almacen = this.almacen;
    if (!almacen) throw new NotFoundException();
    const falta = faltaEnArchivo(nombre, 1);
    if (falta) throw new BadRequestException(falta);
    const enorme = anunciado ? faltaEnArchivo(nombre, anunciado) : '';
    if (enorme) throw new PayloadTooLargeException(enorme);
    const suyas = this.llegando.get(yo.empresaId) ?? [];
    if (suyas.length >= A_LA_VEZ)
      throw new ConflictException('Tu empresa está subiendo varios archivos a la vez. Espera a que termine alguno.');
    // Sin anunciar, puede llegar a ser tan grande como se admita.
    const reserva = anunciado || topeDe(nombre);
    const yaVienen = suyas.reduce((a, b) => a + b, 0);
    suyas.push(reserva);
    this.llegando.set(yo.empresaId, suyas);
    try {
      await this.cabe(this.db.pool, yo.empresaId, ideaId, anunciado + yaVienen);
      await this.recibir(yo, ideaId, nombre, contenido, transaccion, almacen);
    } finally {
      suyas.splice(suyas.indexOf(reserva), 1);
      if (!suyas.length) this.llegando.delete(yo.empresaId);
    }
  }

  private async recibir(
    yo: Yo,
    ideaId: string,
    nombre: string,
    contenido: Readable,
    transaccion: (hacer: (c: Conexion) => Promise<void>) => Promise<void>,
    almacen: Almacen,
  ): Promise<void> {
    const id = randomUUID();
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
    // Espera aquí a que lo revise el antivirus: al almacén no llega nada sin revisar.
    const espera = await sinNombre(join(tmpdir(), `landu-${id}`));
    const abrir = () => Readable.from(desdeElPrincipio(espera), { objectMode: false });
    let enviado = false;
    try {
      await pipeline(contenido, medir, (llega: AsyncIterable<Buffer>) => espera.writeFile(llega));
      if (!bytes) throw new BadRequestException(faltaEnArchivo(nombre, 0));
      if (faltaEnArchivo(nombre, bytes)) throw new PayloadTooLargeException(faltaEnArchivo(nombre, bytes));
      await this.antivirus.revisar(abrir);
      enviado = true;
      await almacen.guardar(id, abrir, bytes).catch((e: unknown) => this.noResponde('guardar', e));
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
      // También si guardarlo ha fallado: puede haber llegado aunque no haya contestado.
      if (enviado) await almacen.borrar(id).catch(() => this.log.error(`Se ha quedado un archivo sin dueño: ${id}`));
      throw e;
    } finally {
      await espera.close();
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

  /** Si falla, lo dice: quien lo llama no debe dar por borrado lo que sigue guardado. */
  async borrar(id: string): Promise<void> {
    await this.almacen?.borrar(id).catch((e: unknown) => this.noResponde('borrar', e));
  }

  abrir({ id, nombre, bytes }: Pick<Archivo, 'id' | 'nombre' | 'bytes'>): Abierto {
    const almacen = this.almacen;
    if (!almacen) throw new NotFoundException();
    return {
      nombre,
      bytes,
      leer: (desde, hasta) => almacen.leer(id, desde, hasta).catch((e: unknown) => this.noResponde('abrir', e)),
    };
  }

  /** En los registros, solo el tipo de fallo. */
  private noResponde(hacer: 'guardar' | 'abrir' | 'borrar', e: unknown): never {
    const { code, name } = e as { code?: string; name?: string };
    this.log.error(`No se ha podido ${hacer} un archivo: ${code ?? name ?? 'error'}`);
    throw new ConflictException(`Ahora no podemos ${hacer} el archivo. Prueba otra vez en unos minutos.`);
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

/** Un fichero que ya no está en ninguna carpeta: desaparece al cerrarlo, también si el servicio se corta. */
async function sinNombre(sitio: string): Promise<FileHandle> {
  const f = await open(sitio, 'wx+', 0o600);
  await unlink(sitio);
  return f;
}

/** No usa los flujos del propio fichero: cada uno lo deja ocupado y después no se cierra nunca. */
async function* desdeElPrincipio(f: FileHandle): AsyncGenerator<Buffer> {
  for (let leidos = 0; ;) {
    const { bytesRead, buffer } = await f.read(Buffer.allocUnsafe(TROZO), 0, TROZO, leidos);
    if (!bytesRead) return;
    leidos += bytesRead;
    yield buffer.subarray(0, bytesRead);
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
export async function mandar(res: Respuesta, a: Abierto, rango?: string): Promise<void> {
  const { tipo, seVe } = ARCHIVOS[extension(a.nombre)] ?? { tipo: 'application/octet-stream' };
  const pedido = /^bytes=(\d*)-(\d*)$/.exec(rango ?? '');
  const ultimo = a.bytes - 1;
  let [desde, hasta] = [0, ultimo];
  const troceado = Boolean(pedido && (pedido[1] || pedido[2]));
  if (pedido && troceado) {
    if (pedido[1]) [desde, hasta] = [Number(pedido[1]), pedido[2] ? Math.min(Number(pedido[2]), ultimo) : ultimo];
    else desde = Math.max(0, a.bytes - Number(pedido[2]));
    if (desde > hasta) {
      res.status(416);
      res.header('Content-Range', `bytes */${a.bytes}`);
      res.send();
      return;
    }
  }
  // Antes que las cabeceras: si no se puede abrir, la respuesta es otra.
  const contenido = await a.leer(desde, hasta);
  if (troceado) {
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
  res.send(contenido);
}
