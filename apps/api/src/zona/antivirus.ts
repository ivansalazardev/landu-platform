import { createConnection } from 'node:net';
import { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import { ConflictException, Inject, Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';

/** Dirección de ClamAV, `tcp://servidor:3310`. Sin ella no se revisa nada. */
export const ANTIVIRUS = Symbol('ANTIVIRUS');
/** Un vídeo de 300 MB tarda. Más de esto cortaría antes el proxy, que espera cinco minutos. */
const PLAZO_MS = 280_000;
const DIA_MS = 86_400_000;
const FIRMAS_VIEJAS_MS = 7 * DIA_MS;

/** Cada trozo va detrás de lo que ocupa. Uno vacío sería el final: el resto se quedaría sin revisar. */
async function* enTrozos(contenido: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
  yield Buffer.from('zINSTREAM\0');
  for await (const trozo of contenido) {
    if (!trozo.length) continue;
    const ocupa = Buffer.alloc(4);
    ocupa.writeUInt32BE(trozo.length);
    yield ocupa;
    yield trozo;
  }
  yield Buffer.alloc(4);
}

/** Revisa con ClamAV lo que suben las personas. Si no contesta, el archivo no se admite. */
@Injectable()
export class Antivirus {
  private readonly log = new Logger('Antivirus');
  private firmasMiradas = 0;

  constructor(@Inject(ANTIVIRUS) private readonly url: string | null) {}

  /** No devuelve nada si está limpio. El motivo de lo que falla ya está escrito para personas. */
  async revisar(abrir: () => AsyncIterable<Buffer>, plazo = PLAZO_MS): Promise<void> {
    if (!this.url) return;
    let dice: string;
    try {
      dice = await this.pedir(enTrozos(abrir()), plazo);
      if (!/^stream: (OK|.+ FOUND)$/.test(dice)) throw new Error(dice || 'sin respuesta');
    } catch (e) {
      const { code, message } = e as Error & { code?: string };
      this.log.error(`No se ha podido revisar un archivo: ${code ?? message}`);
      throw new ConflictException('Ahora no podemos comprobar si es seguro. Prueba otra vez en unos minutos.');
    }
    void this.mirarFirmas();
    if (dice === 'stream: OK') return;
    const hallado = dice.slice('stream: '.length, -' FOUND'.length);
    this.log.warn(`Archivo rechazado: ${hallado}`);
    if (hallado.startsWith('Heuristics.Encrypted.'))
      throw new UnprocessableEntityException(
        'Tiene contraseña y no podemos comprobar si es seguro. Quítasela y vuelve a subirlo.',
      );
    if (hallado.startsWith('Heuristics.Limits.'))
      throw new UnprocessableEntityException(
        'Es demasiado complejo para comprobar si es seguro. Prueba a dividirlo en varios.',
      );
    throw new UnprocessableEntityException(
      'No lo hemos guardado: nuestro antivirus ha encontrado algo peligroso. Revísalo antes de volver a subirlo.',
    );
  }

  /** Un antivirus sin actualizar parece que protege. Se mira una vez al día y no para a nadie. */
  private async mirarFirmas(): Promise<void> {
    if (Date.now() - this.firmasMiradas < DIA_MS) return;
    this.firmasMiradas = Date.now();
    const version = await this.pedir([Buffer.from('zVERSION\0')], PLAZO_MS).catch(() => '');
    const de = Date.parse(version.split('/')[2] ?? '');
    if (!(Date.now() - de < FIRMAS_VIEJAS_MS)) this.log.error(`El antivirus lleva días sin actualizarse: ${version}`);
  }

  private async pedir(manda: AsyncIterable<Buffer> | Iterable<Buffer>, plazo: number): Promise<string> {
    const { hostname, port } = new URL(this.url!);
    const conexion = createConnection({ host: hostname, port: Number(port), signal: AbortSignal.timeout(plazo) });
    const envio = Readable.from(manda);
    envio.on('error', (e) => conexion.destroy(e));
    // Se deja abierta: cierra él cuando ha contestado.
    envio.pipe(conexion, { end: false });
    try {
      return (await text(conexion)).replace(/\0$/, '');
    } finally {
      envio.destroy();
      conexion.destroy();
    }
  }
}
