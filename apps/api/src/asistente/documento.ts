import { extname, join } from 'node:path';
import type { Readable } from 'node:stream';
import { Worker } from 'node:worker_threads';
import { ConflictException, PayloadTooLargeException, RequestTimeoutException } from '@nestjs/common';
import { extension, MAXIMO_DOCUMENTO, type TextoLeido } from '@landu/contracts';

/** Hilos que leen a la vez en todo el servicio. Los demás esperan su turno. */
const HILOS = 3;
let leyendo = 0;
const esperan: (() => void)[] = [];
/** Archivos en memoria a la vez: de una empresa, para que no deje sin sitio a las demás, y entre todas. */
const POR_EMPRESA = 2;
const ENTRE_TODAS = 12;
const abiertos = new Map<string, number>();

/** Se pide antes de recibir nada: lo que no cabe no llega a ocupar memoria. */
export async function conSitio<T>(empresaId: string, hacer: () => Promise<T>): Promise<T> {
  const suyos = abiertos.get(empresaId) ?? 0;
  const todos = [...abiertos.values()].reduce((s, n) => s + n, 0);
  if (suyos >= POR_EMPRESA || todos >= ENTRE_TODAS)
    throw new ConflictException('Estamos leyendo otros archivos. Prueba otra vez en un momento.');
  abiertos.set(empresaId, suyos + 1);
  try {
    return await hacer();
  } finally {
    const quedan = abiertos.get(empresaId)! - 1;
    if (quedan) abiertos.set(empresaId, quedan);
    else abiertos.delete(empresaId);
  }
}

async function esperarTurno(hasta: AbortSignal): Promise<void> {
  if (leyendo < HILOS) return void leyendo++;
  await new Promise<void>((bien, mal) => {
    const me = () => {
      hasta.removeEventListener('abort', fuera);
      bien();
    };
    const fuera = () => {
      esperan.splice(esperan.indexOf(me), 1);
      mal(new Error('Plazo'));
    };
    hasta.addEventListener('abort', fuera, { once: true });
    esperan.push(me);
  });
}
/** El sitio pasa al siguiente sin soltarse. */
function dejarTurno(): void {
  const siguiente = esperan.shift();
  if (siguiente) siguiente();
  else leyendo--;
}

const hilo = (nombre: string, bytes: Uint8Array, hasta: AbortSignal) =>
  new Promise<TextoLeido>((bien, mal) => {
    const w = new Worker(join(__dirname, `documento.worker${extname(__filename)}`), {
      workerData: { tipo: extension(nombre), bytes, tope: MAXIMO_DOCUMENTO },
      resourceLimits: { maxOldGenerationSizeMb: 256 },
      // Lo que se queje la librería del documento podría llevar trozos de él.
      stdout: true,
      stderr: true,
      env: {},
    });
    const acabar = (hacer: () => void) => {
      hasta.removeEventListener('abort', tarde);
      hacer();
      void w.terminate();
    };
    const tarde = () => acabar(() => mal(new Error('Plazo')));
    hasta.addEventListener('abort', tarde, { once: true });
    w.once('message', (l: TextoLeido) => acabar(() => bien(l)));
    w.once('error', (e) => acabar(() => mal(e)));
    w.once('exit', () => acabar(() => mal(new Error('Ha acabado sin contestar'))));
  });

/** El texto de un documento, sin lo que delata a personas en las tablas. No se guarda. */
export async function leerDocumento(nombre: string, bytes: Uint8Array, segundos = 20): Promise<TextoLeido> {
  let leido: TextoLeido | null = null;
  try {
    const hasta = AbortSignal.timeout(segundos * 1000);
    await esperarTurno(hasta);
    try {
      hasta.throwIfAborted();
      leido = await hilo(nombre, bytes, hasta);
    } finally {
      dejarTurno();
    }
  } catch {
    // Roto, con contraseña o demasiado grande por dentro: para la persona es lo mismo.
  }
  if (!leido) throw new ConflictException('No hemos podido leerlo. Si tiene contraseña, quítala.');
  if (!leido.texto)
    throw new ConflictException('No tiene texto que se pueda leer. Puede que sea un documento escaneado.');
  return leido;
}

/** Lo que puede tardar en llegar un archivo. */
const LLEGADA_MS = 120_000;
/** Entero en la memoria, hasta un tope. */
export async function enMemoria(contenido: Readable, tope: number): Promise<Buffer> {
  const trozos: Buffer[] = [];
  let bytes = 0;
  const plazo = setTimeout(() => contenido.destroy(new RequestTimeoutException()), LLEGADA_MS);
  try {
    for await (const t of contenido as AsyncIterable<Buffer>) {
      bytes += t.length;
      if (bytes > tope) throw new PayloadTooLargeException('Pesa demasiado.');
      trozos.push(t);
    }
  } finally {
    clearTimeout(plazo);
  }
  return Buffer.concat(trozos);
}
