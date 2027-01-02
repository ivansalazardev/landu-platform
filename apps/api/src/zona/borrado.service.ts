import { Inject, Injectable, Logger } from '@nestjs/common';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { transaccion } from './transaccion';

/** Los mismos que promete el apartado 7 de la política de privacidad: si cambia uno, cambia el otro. */
const PLAZO = {
  reto: '12 months',
  solicitud: '6 months',
  propuesta: '12 months',
  aviso: '30 days',
  invitacion: '30 days',
  plan: '30 days',
  novedades: '12 months',
};
const POR_TANDA = 200;

/** Borra lo que ha cumplido su plazo. No se puede deshacer: ante la duda, una regla no borra. */
@Injectable()
export class BorradoService {
  private readonly log = new Logger('Borrado');
  private enCurso = false;

  constructor(@Inject(DB) private readonly db: DbConnection) {}

  private readonly reglas: Record<string, () => Promise<number>> = {
    /** Con una idea o una ficha detrás, el reto ha seguido adelante: es de la cuenta de esa empresa. */
    'retos de la web': () =>
      this.hacer(
        `DELETE FROM retos_entrantes e WHERE contacto_at < now() - interval '${PLAZO.reto}'
           AND NOT EXISTS (SELECT 1 FROM retos r WHERE r.entrante_id = e.id)
           AND NOT EXISTS (SELECT 1 FROM ideas i WHERE i.entrante_id = e.id)`,
      ),
    'solicitudes rechazadas': () =>
      this.hacer(
        `DELETE FROM solicitudes_alta WHERE empresa_id IS NULL AND resuelta_at < now() - interval '${PLAZO.solicitud}'`,
      ),
    'propuestas no elegidas': () => this.propuestas(),
    'copias de avisos': () => this.hacer(`DELETE FROM avisos WHERE creado_at < now() - interval '${PLAZO.aviso}'`),
    /** Quien pidió entrar por el dominio de su empresa y nunca abrió el enlace. Si acaba de pedir otro, se espera. */
    'invitaciones sin abrir': () =>
      this.hacer(
        `WITH viejas AS (
           SELECT id FROM personas p WHERE origen = 'dominio' AND entro_at IS NULL AND baja_at IS NULL
             AND creada_at < now() - interval '${PLAZO.invitacion}'
             AND NOT EXISTS (SELECT 1 FROM accesos a WHERE a.persona_id = p.id AND a.caduca_at > now())
             AND NOT EXISTS (SELECT 1 FROM avisos v WHERE v.persona_id = p.id AND v.da_acceso
                             AND v.creado_at > now() - interval '7 days')
           FOR UPDATE SKIP LOCKED
         ), a AS (DELETE FROM avisos WHERE persona_id IN (SELECT id FROM viejas)),
         b AS (DELETE FROM accesos WHERE persona_id IN (SELECT id FROM viejas))
         DELETE FROM personas WHERE id IN (SELECT id FROM viejas)`,
      ),
    /** Quien se da de baja pierde la fecha del permiso: vuelve al plazo corto. */
    'planes pedidos': () =>
      this.hacer(
        `DELETE FROM planes_pedidos WHERE pedido_at < now() - interval '${PLAZO.plan}'
           AND (novedades_at IS NULL OR novedades_at < now() - interval '${PLAZO.novedades}')`,
      ),
    /** Los enlaces usados se quedan: dicen quién ha entrado por cada empresa. */
    'enlaces sin usar': () => this.hacer('DELETE FROM accesos WHERE usado_at IS NULL AND caduca_at < now()'),
    sesiones: () => this.hacer('DELETE FROM sesiones WHERE caduca_at < now()'),
    'permisos de conexiones': async () =>
      (await this.hacer('DELETE FROM conexion_solicitudes WHERE caduca_at < now()')) +
      (await this.hacer('DELETE FROM conexion_codigos WHERE caduca_at < now()')) +
      (await this.hacer('DELETE FROM conexion_llaves WHERE caduca_at < now()')),
  };

  /** Si una regla falla, las demás siguen, y esa se repite la próxima vez. */
  async alDia(): Promise<void> {
    if (this.enCurso) return;
    this.enCurso = true;
    try {
      for (const [que, regla] of Object.entries(this.reglas)) {
        try {
          const n = await regla();
          // Cuántos, nunca de quién.
          if (n) this.log.log(`Plazo cumplido, ${que}: ${n}`);
        } catch (e) {
          this.log.error(`No se ha podido borrar, ${que}: ${(e as { code?: string }).code ?? 'error'}`);
        }
      }
    } finally {
      this.enCurso = false;
    }
  }

  private async hacer(sql: string): Promise<number> {
    return (await this.db.pool.query(sql)).rowCount ?? 0;
  }

  /** Con sus pruebas y los mensajes de ese proveedor. La elegida se queda con el proyecto. */
  private async propuestas(): Promise<number> {
    // Si los cerró la versión anterior del servicio, no lo apuntó: cuentan desde hoy.
    await this.hacer(
      "UPDATE retos SET cerrado_at = now() WHERE cerrado_at IS NULL AND estado IN ('elegido', 'cerrado')",
    );
    return transaccion(this.db, async (c) => {
      // Bloqueado, nadie puede reabrirlo mientras tanto.
      const retos = await c.query<{ id: string }>(
        `SELECT r.id FROM retos r WHERE r.estado IN ('elegido', 'cerrado')
           AND r.cerrado_at < now() - interval '${PLAZO.propuesta}'
           AND EXISTS (SELECT 1 FROM candidaturas x WHERE x.reto_id = r.id AND x.id IS DISTINCT FROM r.elegida_id)
         ORDER BY r.cerrado_at LIMIT ${POR_TANDA} FOR UPDATE SKIP LOCKED`,
      );
      const { rows } = await c.query<{ id: string }>(
        `SELECT x.id FROM candidaturas x JOIN retos r ON r.id = x.reto_id
         WHERE r.id = ANY($1) AND x.id IS DISTINCT FROM r.elegida_id`,
        [retos.rows.map((r) => r.id)],
      );
      const sobran = [rows.map((x) => x.id)];
      await c.query('DELETE FROM reto_mensajes WHERE candidatura_id = ANY($1)', sobran);
      await c.query('DELETE FROM propuestas WHERE candidatura_id = ANY($1)', sobran);
      return (await c.query('DELETE FROM candidaturas WHERE id = ANY($1)', sobran)).rowCount ?? 0;
    });
  }
}
