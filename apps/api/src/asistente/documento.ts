import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { Readable } from 'node:stream';
import {
  ConflictException,
  PayloadTooLargeException,
  RequestTimeoutException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { extension, MAXIMO_DOCUMENTO, type TextoLeido } from '@landu/contracts';

/** Procesos que leen a la vez. Los demás documentos esperan su turno. */
const PROCESOS = 2;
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
  if (leyendo < PROCESOS) return void leyendo++;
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

/**
 * Un documento pequeño puede ocupar gigas al abrirse, y el tope de memoria de Node no cuenta lo que descomprimen las
 * librerías. Se mira desde fuera lo que ocupa el proceso y se corta. Fuera de Linux no se puede mirar.
 */
const TOPE_MEMORIA = 400 * 1024 * 1024;
const PAGINA = 4096;
const ocupa = (pid: number) => {
  try {
    return Number(readFileSync(`/proc/${pid}/statm`, 'utf8').split(' ')[1]) * PAGINA;
  } catch {
    return 0;
  }
};
const aparte = (nombre: string, bytes: Uint8Array, hasta: AbortSignal) =>
  new Promise<TextoLeido>((bien, mal) => {
    const p = fork(join(__dirname, `documento.worker${extname(__filename)}`), {
      execArgv: [...process.execArgv, '--max-old-space-size=256'],
      serialization: 'advanced',
      // Lo que se queje la librería del documento podría llevar trozos de él.
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      env: {},
    });
    const acabar = (hacer: () => void) => {
      clearInterval(vigila);
      hasta.removeEventListener('abort', fallo);
      hacer();
      p.kill('SIGKILL');
    };
    const fallo = () => acabar(() => mal(new Error('No se ha podido leer')));
    const vigila = setInterval(() => ocupa(p.pid ?? 0) > TOPE_MEMORIA && fallo(), 25);
    hasta.addEventListener('abort', fallo, { once: true });
    p.once('message', (l) => acabar(() => bien(l as TextoLeido)));
    p.once('error', fallo);
    p.once('exit', fallo);
    p.send({ tipo: extension(nombre), bytes, tope: MAXIMO_DOCUMENTO }, (e) => e && fallo());
  });

/** El texto de un documento, sin lo que delata a personas en las tablas. No se guarda. */
export async function leerDocumento(nombre: string, bytes: Uint8Array, segundos = 20): Promise<TextoLeido> {
  let leido: TextoLeido | null = null;
  try {
    const hasta = AbortSignal.timeout(segundos * 1000);
    await esperarTurno(hasta);
    try {
      hasta.throwIfAborted();
      leido = await aparte(nombre, bytes, hasta);
    } finally {
      dejarTurno();
    }
  } catch {
    // Roto, con contraseña o demasiado grande por dentro: para la persona es lo mismo.
  }
  if (!leido) throw new UnprocessableEntityException('No hemos podido leerlo. Si tiene contraseña, quítala.');
  if (!leido.texto)
    throw new UnprocessableEntityException('No tiene texto que se pueda leer. Puede que sea un documento escaneado.');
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
