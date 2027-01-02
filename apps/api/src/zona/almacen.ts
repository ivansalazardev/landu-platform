import { createWriteStream } from 'node:fs';
import { mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { RetosConfig } from '../retos/config';

/** Dónde queda el contenido de los archivos. Cada uno se llama como su fila de `idea_archivos`. */
export interface Almacen {
  guardar(id: string, abrir: () => Readable, bytes: number): Promise<void>;
  /** Del byte `desde` al `hasta`, los dos incluidos. Falla antes de dar nada si no está. */
  leer(id: string, desde: number, hasta: number): Promise<Readable>;
  /** Borrar uno que no está no es un fallo. */
  borrar(id: string): Promise<void>;
}
/** `null`: no se adjunta nada. */
export const ALMACEN = Symbol('ALMACEN');

/** Una carpeta de este ordenador, para desarrollar y probar sin nube. */
class Carpeta implements Almacen {
  constructor(private readonly carpeta: string) {}

  async guardar(id: string, abrir: () => Readable): Promise<void> {
    await mkdir(this.carpeta, { recursive: true });
    await pipeline(abrir(), createWriteStream(join(this.carpeta, id), { flags: 'wx', mode: 0o600 }));
  }

  async leer(id: string, start: number, end: number): Promise<Readable> {
    return (await open(join(this.carpeta, id))).createReadStream({ start, end });
  }

  async borrar(id: string): Promise<void> {
    await unlink(join(this.carpeta, id)).catch((e: { code?: string }) => {
      if (e.code !== 'ENOENT') throw e;
    });
  }
}

const CONECTAR_MS = 5_000;
const CONTESTAR_MS = 60_000;
/** Quien lo ha quitado está esperando. Si no da tiempo, se borra después. */
const BORRAR_MS = 10_000;
/** Una descarga que nadie lee suelta su conexión. Si era un vídeo en pausa, el navegador pide el resto al seguir. */
const PARADA_MS = 120_000;
/** Cada persona que ve un vídeo ocupa una conexión mientras lo ve. */
const CONEXIONES = 200;

/**
 * Un cubo de Amazon S3, o de otro compatible. Las credenciales son las del propio servicio en AWS; no hay clave que
 * guardar. Nadie llega al cubo desde fuera: todo pasa por aquí, que es donde se mira quién puede verlo.
 */
class Cubo implements Almacen {
  private readonly cliente: S3Client;
  /** Con conexiones aparte: muchas descargas a la vez no impiden subir ni borrar. */
  private readonly lector: S3Client;

  constructor(
    private readonly cubo: string,
    region: string,
    endpoint?: string,
  ) {
    const abrir = (socketTimeout?: number) =>
      new S3Client({
        region,
        endpoint,
        forcePathStyle: Boolean(endpoint),
        requestHandler: {
          connectionTimeout: CONECTAR_MS,
          requestTimeout: CONTESTAR_MS,
          throwOnRequestTimeout: true,
          socketTimeout,
          httpAgent: { maxSockets: CONEXIONES },
          httpsAgent: { maxSockets: CONEXIONES },
        },
      });
    this.cliente = abrir();
    this.lector = abrir(PARADA_MS);
  }

  async guardar(Key: string, abrir: () => Readable, ContentLength: number): Promise<void> {
    await this.cliente.send(new PutObjectCommand({ Bucket: this.cubo, Key, Body: abrir(), ContentLength }));
  }

  async leer(Key: string, desde: number, hasta: number): Promise<Readable> {
    const Range = `bytes=${desde}-${hasta}`;
    return (await this.lector.send(new GetObjectCommand({ Bucket: this.cubo, Key, Range }))).Body as Readable;
  }

  async borrar(Key: string): Promise<void> {
    await this.cliente.send(new DeleteObjectCommand({ Bucket: this.cubo, Key }), {
      abortSignal: AbortSignal.timeout(BORRAR_MS),
    });
  }
}

export function crearAlmacen(
  c: Pick<RetosConfig, 'ARCHIVOS_DIR' | 'ARCHIVOS_CUBO' | 'ARCHIVOS_REGION' | 'ARCHIVOS_S3_URL'>,
): Almacen | null {
  if (c.ARCHIVOS_CUBO) return new Cubo(c.ARCHIVOS_CUBO, c.ARCHIVOS_REGION!, c.ARCHIVOS_S3_URL);
  return c.ARCHIVOS_DIR ? new Carpeta(c.ARCHIVOS_DIR) : null;
}
