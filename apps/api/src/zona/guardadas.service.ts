import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { GuardadasZona, Yo } from '@landu/contracts';
import { AVISAR_DIAS, avisoQueToca, avisosQueFaltan, resumirLicitacion, type Licitacion } from '@landu/core';
import type { DbConnection } from '@landu/db';
import { LicitacionesService } from '../licitaciones/licitaciones.service';
import { DB } from '../retos/retos.service';
import { avisoDeLicitacion } from './avisos';
import { AvisosService } from './avisos.service';
import { transaccion } from './transaccion';

const MAX = 200;
/** El anuncio puede quedarse sin plazo: esas van al final. */
const cierre = (l: Licitacion) => (l.cierra ? Date.parse(l.cierra) : 0);

interface Fila {
  empresa_id: string;
  ruta: string;
  guardada_at: Date;
  avisada_at: Date | null;
}

/** Las licitaciones que guarda un proveedor y el aviso antes de que cierren. */
@Injectable()
export class GuardadasService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(LicitacionesService) private readonly licitaciones: LicitacionesService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
  ) {}

  /** Primero las abiertas, la que antes cierra delante. Después, las demás, la última en cerrar delante. */
  async lista(yo: Yo, ahora = new Date()): Promise<GuardadasZona> {
    soloProveedor(yo);
    const { rows } = await this.db.pool.query<{ ruta: string }>(
      'SELECT ruta FROM licitaciones_guardadas WHERE empresa_id = $1',
      [yo.empresaId],
    );
    const porCorreo = await this.porCorreo(yo);
    const todas = (
      await this.licitaciones.deRutas(
        rows.map((r) => r.ruta),
        ahora,
      )
    ).sort((a, b) => cierre(a) - cierre(b));
    const abiertas = todas.filter((l) => l.situacion === 'abierta');
    const cerradas = todas.filter((l) => l.situacion !== 'abierta').reverse();
    return {
      guardadas: [...abiertas, ...cerradas].map((l) => ({
        licitacion: resumirLicitacion(l),
        situacion: l.situacion,
        avisos:
          porCorreo && l.situacion === 'abierta' ? avisosQueFaltan(l.cierra, ahora).map((m) => m.toISOString()) : [],
      })),
      porCorreo,
    };
  }

  /** Guardar dos veces la misma no cambia nada. */
  async guardar(yo: Yo, ruta: string): Promise<GuardadasZona> {
    soloProveedor(yo);
    const [l] = await this.licitaciones.deRutas([ruta]);
    if (!l) throw new NotFoundException();
    if (l.situacion !== 'abierta')
      throw new ConflictException('Ya no admite ofertas, así que no hay plazo que vigilar.');
    await this.db.pool.query(
      `INSERT INTO licitaciones_guardadas (empresa_id, ruta)
       SELECT $1, $2 WHERE (SELECT count(*) FROM licitaciones_guardadas WHERE empresa_id = $1) < ${MAX}
       ON CONFLICT DO NOTHING`,
      [yo.empresaId, ruta],
    );
    // Aparte: así también ve la que otra persona estuviera guardando a la vez.
    const { rowCount } = await this.db.pool.query(
      'SELECT 1 FROM licitaciones_guardadas WHERE empresa_id = $1 AND ruta = $2',
      [yo.empresaId, ruta],
    );
    if (!rowCount) throw new ConflictException(`Ya tienes ${MAX} guardadas. Quita alguna para guardar otra.`);
    return this.lista(yo);
  }

  async quitar(yo: Yo, ruta: string): Promise<GuardadasZona> {
    soloProveedor(yo);
    await this.db.pool.query('DELETE FROM licitaciones_guardadas WHERE empresa_id = $1 AND ruta = $2', [
      yo.empresaId,
      ruta,
    ]);
    return this.lista(yo);
  }

  /** Apunta los correos que tocan. Se llama cada pocos minutos; el mismo aviso no sale dos veces. */
  async avisar(ahora = new Date()): Promise<void> {
    if (!this.avisos.hayCorreo) return;
    // Lo que diga el anuncio puede haber cambiado: aquí solo se descarta lo que seguro que no toca.
    const { rows } = await this.db.pool.query<Fila>(
      `SELECT g.* FROM licitaciones_guardadas g LEFT JOIN licitaciones l USING (ruta)
       WHERE l.cierra IS NULL OR (l.cierra > $1 AND l.cierra <= $1::timestamptz + interval '${AVISAR_DIAS[0]} days')`,
      [ahora],
    );
    if (!rows.length) return;
    const abiertas = new Map(
      (await this.licitaciones.deRutas([...new Set(rows.map((r) => r.ruta))], ahora))
        .filter((l) => l.situacion === 'abierta')
        .map((l) => [l.ruta, l]),
    );
    for (const g of rows) {
      const l = abiertas.get(g.ruta);
      const toca = l && avisoQueToca({ cierra: l.cierra, guardadaAt: g.guardada_at, avisadaAt: g.avisada_at }, ahora);
      if (!l || !toca) continue;
      await transaccion(this.db, async (c) => {
        // Con dos copias del servicio, o si la acaba de quitar, la segunda no encuentra nada que apuntar.
        const { rowCount } = await c.query(
          `UPDATE licitaciones_guardadas SET avisada_at = $3
           WHERE empresa_id = $1 AND ruta = $2 AND (avisada_at IS NULL OR avisada_at < $4)`,
          [g.empresa_id, g.ruta, ahora, toca],
        );
        if (rowCount) await this.avisos.apuntar(c, [avisoDeLicitacion(g.empresa_id, l)]);
      });
    }
    this.avisos.empezar();
  }

  /** Si le llega a quien pregunta, no a otra persona de su empresa. */
  private async porCorreo(yo: Yo): Promise<boolean> {
    if (!this.avisos.hayCorreo) return false;
    const { rowCount } = await this.db.pool.query(
      "SELECT 1 FROM personas WHERE id = $1 AND firme AND 'licitaciones' <> ALL(sin_avisos)",
      [yo.personaId],
    );
    return Boolean(rowCount);
  }
}

function soloProveedor(yo: Yo): void {
  if (yo.parte !== 'proveedor') throw new NotFoundException();
}
