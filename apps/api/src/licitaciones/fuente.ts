import { setTimeout as esperar } from 'node:timers/promises';
import { Unzip, UnzipInflate } from 'fflate';

/**
 * Plataforma de Contratación del Sector Público. Publica los cambios en páginas encadenadas, de lo último a lo más
 * antiguo, y un ZIP por mes. Son dos fuentes: los organismos que usan la plataforma y las comunidades con la suya.
 */
export const FUENTES = [
  { nombre: 'estatal', carpeta: 'sindicacion_643', fichero: 'licitacionesPerfilesContratanteCompleto3' },
  { nombre: 'autonomica', carpeta: 'sindicacion_1044', fichero: 'PlataformasAgregadasSinMenores' },
] as const;
export type Fuente = (typeof FUENTES)[number];
export const URL_OFICIAL = 'https://contrataciondelsectorpublico.gob.es/sindicacion';

const INTENTOS = 4;

export class LectorFuente {
  constructor(
    private readonly base: string,
    private readonly espera = 20_000,
  ) {}

  /** La primera página si no se dice otra. */
  pagina(f: Fuente, fichero = `${f.fichero}.atom`): Promise<string> {
    return this.insistir(async () => (await this.pedir(`${f.carpeta}/${fichero}`))!.text());
  }

  /**
   * Lee los ficheros del ZIP de un mes (AAAAMM) según llegan, sin guardarlo entero. `false` si ese mes no existe.
   * `enCurso`: el de este mes tarda unos días en publicarse y, mientras, la fuente contesta 200 con una página de error.
   * En los demás meses, esa página es una avería.
   */
  mes(f: Fuente, mes: string, leer: (xml: string) => Promise<void>, enCurso = false): Promise<boolean> {
    return this.insistir(async () => {
      const res = await this.pedir(`${f.carpeta}/${f.fichero}_${mes}.zip`, true);
      if (!res) return false;
      if (enCurso && res.headers.get('content-type')?.startsWith('text/html')) {
        await res.body?.cancel();
        return false;
      }
      const listos: string[] = [];
      let fallo: Error | null = null;
      let pendientes = 0;
      let vistos = 0;
      const zip = new Unzip((fichero) => {
        const texto = new TextDecoder();
        let xml = '';
        pendientes += 1;
        vistos += 1;
        fichero.ondata = (e, datos, fin) => {
          if (e) fallo = e;
          else xml += texto.decode(datos, { stream: !fin });
          if (!e && fin) {
            pendientes -= 1;
            listos.push(xml);
            xml = '';
          }
        };
        fichero.start();
      });
      zip.register(UnzipInflate);
      for await (const trozo of res.body!) {
        zip.push(trozo as Uint8Array);
        if (fallo) throw fallo;
        while (listos.length) await leer(listos.shift()!);
      }
      zip.push(new Uint8Array(0), true);
      // Una página de mantenimiento también llega como correcta: sin ficheros dentro, no es el mes.
      if (fallo || pendientes || !vistos) throw fallo ?? new Error('El ZIP ha llegado cortado o vacío.');
      while (listos.length) await leer(listos.shift()!);
      return true;
    });
  }

  private async pedir(ruta: string, puedeFaltar = false): Promise<Response | null> {
    const res = await fetch(`${this.base}/${ruta}`);
    if (puedeFaltar && res.status === 404) return null;
    if (!res.ok) throw new Error(`La fuente responde ${res.status}`);
    return res;
  }

  /** Corta conexiones a menudo. Repetir es seguro: guardar dos veces lo mismo no cambia nada. */
  private async insistir<T>(hacer: () => Promise<T>): Promise<T> {
    for (let intento = 1; ; intento += 1) {
      try {
        return await hacer();
      } catch (e) {
        if (intento === INTENTOS) throw e;
        await esperar(this.espera * intento);
      }
    }
  }
}
