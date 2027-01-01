import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { FichaLicitacion, ListaLicitaciones } from '@landu/contracts';
import {
  componer,
  numeroDe,
  ordenar,
  parecidas,
  resumirLicitacion,
  seleccionada,
  SELECCION,
  type AvisoOficial,
  type Licitacion,
} from '@landu/core';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { FUENTES } from './fuente';

interface Fila {
  ruta: string;
  baja: boolean;
  datos: AvisoOficial;
}
/** La fuente retira igual las que cierra y las que anula: de una retirada solo se sabe que ya no está abierta. */
const avisoDe = (f: Fila): AvisoOficial =>
  f.baja && f.datos.estado === 'PUB' ? { ...f.datos, estado: 'EV' } : f.datos;

@Injectable()
export class LicitacionesService {
  constructor(@Inject(DB) private readonly db: DbConnection) {}

  /** Hasta que no termina la primera carga, solo las elegidas a mano: una lista a medias parecería completa. */
  async lista(ahora = new Date()): Promise<ListaLicitaciones> {
    const comprobada = await this.comprobada();
    const { rows } = await this.db.pool.query<Fila>(
      `SELECT ruta, baja, datos FROM licitaciones
       WHERE ($3 AND estado = 'PUB' AND NOT baja AND cierra > $1 AND datos->>'procedimiento' <> '3') OR ruta = ANY($2)`,
      [ahora, SELECCION.map((s) => s.ruta), comprobada !== null],
    );
    const sueltas = SELECCION.filter((s) => !rows.some((r) => r.ruta === s.ruta));
    const todas = [
      ...rows.map((r) => componer(r.ruta, avisoDe(r), seleccionada(r.datos.numero), ahora)),
      ...sueltas.map((s) => componer(s.ruta, null, s, ahora)),
    ];
    const resumen = (l: Licitacion[]) => ordenar(l.map(resumirLicitacion));
    return {
      abiertas: resumen(todas.filter((l) => l.situacion === 'abierta')),
      cerradas: resumen(todas.filter((l) => l.situacion !== 'abierta' && l.aportacion)),
      comprobada,
    };
  }

  async ficha(ruta: string, ahora = new Date()): Promise<FichaLicitacion> {
    const [licitacion] = await this.deRutas([ruta], ahora);
    if (!licitacion) throw new NotFoundException();
    return { licitacion, parecidas: parecidas(licitacion, (await this.lista(ahora)).abiertas) };
  }

  /** Las que existen de esas direcciones, abiertas o no. */
  async deRutas(rutas: string[], ahora = new Date()): Promise<Licitacion[]> {
    const { rows } = await this.db.pool.query<Fila>('SELECT ruta, baja, datos FROM licitaciones WHERE ruta = ANY($1)', [
      rutas,
    ]);
    const filas = new Map(rows.map((r) => [r.ruta, r]));
    return rutas.flatMap((ruta) => {
      const s = seleccionada(numeroDe(ruta) ?? '');
      const suya = s?.ruta === ruta ? s : undefined;
      const fila = filas.get(ruta);
      // Un anuncio previo todavía no es una licitación: no tiene plazo ni admite ofertas.
      const aviso = fila && fila.datos.estado !== 'PRE' ? avisoDe(fila) : null;
      return aviso || suya ? [componer(ruta, aviso, suya, ahora)] : [];
    });
  }

  /** La lista está completa hasta la fecha de la fuente que lleva más tiempo sin leerse. */
  private async comprobada(): Promise<string | null> {
    const { rows } = await this.db.pool.query<{ terminada_at: Date }>(
      'SELECT terminada_at FROM licitaciones_cargas ORDER BY terminada_at',
    );
    return rows.length === FUENTES.length ? rows[0]!.terminada_at.toISOString() : null;
  }
}
