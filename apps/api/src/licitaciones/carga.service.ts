import { setImmediate as respirar } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { diaMadrid, rutaDe, type AvisoOficial } from '@landu/core';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { FUENTES, LectorFuente, type Fuente } from './fuente';
import { leerAviso, partirPagina, puedeInteresar } from './leer-aviso';

export const LECTOR = Symbol('LECTOR');
const CADA = '20 hours';
/** La primera vez, este mes y los dos anteriores: casi ninguna licitación está abierta más tiempo. */
const MESES = 3;
const MAX_PAGINAS = 500;
const CERROJO = 7_431_207;

/** Trae cada día los cambios de las fuentes oficiales. Si algo falla, se repite entero: guardar dos veces no duplica. */
@Injectable()
export class CargaService {
  private readonly log = new Logger('Licitaciones');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(LECTOR) private readonly lector: LectorFuente,
  ) {}

  /** Lee las fuentes que llevan casi un día sin leerse. Una que falla no impide leer la otra. */
  async alDia(ahora = new Date()): Promise<void> {
    const c = await this.db.pool.connect();
    c.on('error', () => undefined);
    try {
      // Al publicar una versión conviven dos copias un momento: que no lean las dos.
      const { rows } = await c.query<{ libre: boolean }>('SELECT pg_try_advisory_lock($1) AS libre', [CERROJO]);
      if (!rows[0]!.libre) return;
      const { rows: hechas } = await this.db.pool.query<{ fuente: string }>(
        `SELECT fuente FROM licitaciones_cargas WHERE terminada_at > now() - interval '${CADA}'`,
      );
      for (const f of FUENTES.filter((x) => !hechas.some((h) => h.fuente === x.nombre))) {
        try {
          const guardadas = await this.leer(f, ahora);
          this.log.log(`Fuente ${f.nombre}: ${guardadas} avisos de tecnología leídos.`);
        } catch (e) {
          this.log.error(`Fuente ${f.nombre} sin leer: ${(e as Error).message}`);
        }
      }
    } finally {
      // Cerrar la conexión suelta el cerrojo pase lo que pase.
      c.release(true);
    }
  }

  private async leer(f: Fuente, ahora: Date): Promise<number> {
    const { rows } = await this.db.pool.query<{ leido_hasta: Date }>(
      'SELECT leido_hasta FROM licitaciones_cargas WHERE fuente = $1',
      [f.nombre],
    );
    const bajas = new Map<string, Date>();
    let total = 0;
    const procesar = async (xml: string) => {
      const p = partirPagina(xml);
      for (const b of p.bajas) if (b.at > (bajas.get(b.id) ?? new Date(0))) bajas.set(b.id, b.at);
      for (const [i, entrada] of p.entradas.entries()) {
        // Leer una página lleva su tiempo: se deja pasar a quien esté usando la web.
        if (i % 20 === 0) await respirar();
        const aviso = puedeInteresar(entrada) ? leerAviso(entrada) : null;
        if (!aviso) continue;
        await this.guardar(aviso);
        total += 1;
      }
      return p;
    };

    let desde = rows[0]?.leido_hasta.getTime() ?? null;
    if (desde === null) {
      let hasta = 0;
      for (const mes of mesesHasta(ahora, MESES))
        await this.lector.mes(f, mes, async (xml) => {
          hasta = Math.max(hasta, (await procesar(xml)).ultima);
        });
      if (!hasta) throw new Error('No hay ningún mes publicado.');
      desde = hasta;
    }
    // De lo último hacia atrás, hasta enlazar con lo ya leído.
    let ultima = 0;
    let fichero: string | null | undefined;
    for (let n = 0; fichero !== null; n += 1) {
      if (n === MAX_PAGINAS) throw new Error('La cadena de páginas no llega a lo ya leído.');
      const p = await procesar(await this.lector.pagina(f, fichero));
      ultima = Math.max(ultima, p.ultima);
      if (p.primera <= desde) break;
      // Sin más páginas y sin haber enlazado faltaría un tramo: no se da por leído.
      if (!p.siguiente) throw new Error('Falta un tramo entre lo publicado y lo ya leído.');
      fichero = p.siguiente;
    }
    await this.db.pool.query(
      `UPDATE licitaciones l SET baja = TRUE FROM unnest($1::text[], $2::timestamptz[]) AS b (id, at)
       WHERE l.id = b.id AND l.actualizado <= b.at`,
      [[...bajas.keys()], [...bajas.values()]],
    );
    await this.db.pool.query(
      `INSERT INTO licitaciones_cargas (fuente, leido_hasta, terminada_at) VALUES ($1, $2, now())
       ON CONFLICT (fuente) DO UPDATE SET leido_hasta = $2, terminada_at = now()`,
      [f.nombre, new Date(Math.max(ultima, desde))],
    );
    return total;
  }

  /** Gana siempre lo más reciente, se lea en el orden que se lea. */
  private async guardar(a: AvisoOficial): Promise<void> {
    await this.db.pool.query(
      `INSERT INTO licitaciones (id, ruta, estado, cierra, actualizado, datos) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET estado = $3, cierra = $4, actualizado = $5, datos = $6, baja = FALSE
       WHERE licitaciones.actualizado < $5`,
      [a.id, rutaDe(a.titulo, a.numero), a.estado, a.cierra, a.actualizado, a],
    );
  }
}

/** AAAAMM, del más reciente al más antiguo. */
export function mesesHasta(ahora: Date, cuantos: number): string[] {
  const [ano, mes] = diaMadrid(ahora).split('-').map(Number) as [number, number];
  return Array.from({ length: cuantos }, (_, i) =>
    new Date(Date.UTC(ano, mes - 1 - i, 1)).toISOString().slice(0, 7).replace('-', ''),
  );
}
