import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  NOVEDADES,
  PLANES,
  type Interesado,
  type NombrePlan,
  type PedirPlan,
  type PlanAbierto,
} from '@landu/contracts';
import type { DbConnection } from '@landu/db';
import { huella } from '../zona/avisos.service';
import { transaccion } from '../zona/transaccion';
import type { EnviarAviso } from './correo';
import { DB, ENVIAR_AVISO } from './retos.service';

/** Todos los planes en un día, y ni uno más: nadie puede llenar el buzón de otro. */
const AL_DIA = Object.keys(PLANES).length;
/** Ni usar Landu para escribir a mucha gente. */
const EN_TOTAL = 200;

/** Los planes de proyecto que se piden desde la web con un correo. */
@Injectable()
export class PlanesService {
  private readonly log = new Logger('Planes');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ENVIAR_AVISO) private readonly enviar: EnviarAviso | null,
  ) {}

  /** Repetir el mismo envío no manda otro. Si se pasa de los topes, no se guarda nada y se dice. */
  async pedir(p: PedirPlan): Promise<void> {
    if (!this.enviar) throw new ConflictException('Ahora mismo no podemos enviar correos.');
    await transaccion(this.db, async (c) => {
      // De una en una: varias a la vez no se saltan los topes.
      await c.query("SELECT pg_advisory_xact_lock(hashtext('pedir_plan'))");
      // «ana+algo@…» llega al mismo buzón que «ana@…».
      const buzon = (campo: string) => `lower(regexp_replace(${campo}, '[+][^@]*@', '@'))`;
      const { rows: hoy } = await c.query<{ todos: number; suyos: number; repetido: boolean }>(
        `SELECT count(*)::int AS todos, count(*) FILTER (WHERE ${buzon('correo')} = ${buzon('$1::text')})::int AS suyos,
           EXISTS (SELECT 1 FROM planes_pedidos WHERE envio_id = $2) AS repetido
         FROM planes_pedidos WHERE pedido_at > now() - interval '1 day'`,
        [p.correo, p.envioId],
      );
      const { todos, suyos, repetido } = hoy[0]!;
      if (repetido) return;
      if (todos >= EN_TOTAL) this.log.warn(`Tope de ${EN_TOTAL} planes al día: no se envían más hasta mañana.`);
      if (todos >= EN_TOTAL || suyos >= AL_DIA)
        throw new ConflictException('Hoy ya no podemos enviar más planes. Prueba mañana o escríbenos.');
      const { rows } = await c.query<{ id: string }>(
        'INSERT INTO planes_pedidos (envio_id, correo, plan) VALUES ($1, $2, $3) RETURNING id',
        [p.envioId, p.correo, p.plan],
      );
      await c.query(`INSERT INTO avisos (plan_id, da_acceso, asunto, texto, ruta) VALUES ($1, FALSE, $2, $3, 'plan')`, [
        rows[0]!.id,
        `Tu plan: ${PLANES[p.plan]}`,
        'Aquí tienes el plan de proyecto que has pedido: fases, coste orientativo, riesgos y qué preguntar al proveedor.',
      ]);
    });
  }

  /** El permiso es de la dirección, no de cada plan: si lo ha dado en otro, ya lo ha dado. */
  async abrir(enlace: string): Promise<PlanAbierto> {
    const { rows } = await this.db.pool.query<PlanAbierto>(
      `SELECT p.plan, EXISTS (SELECT 1 FROM planes_pedidos o
         WHERE lower(o.correo) = lower(p.correo) AND o.novedades_at IS NOT NULL) AS novedades
       FROM planes_pedidos p WHERE p.enlace_hash = $1`,
      [huella(enlace)],
    );
    if (!rows[0]) throw new NotFoundException();
    return rows[0];
  }

  /**
   * Solo quien recibe el correo puede dar el permiso, y lo da con un gesto aparte: abrir el plan no basta. Repetirlo no
   * alarga el plazo. La baja retira también lo que aceptó al pedir otros planes.
   */
  async novedades(enlace: string, quiere: boolean): Promise<PlanAbierto> {
    if (quiere)
      await this.db.pool.query(
        `UPDATE planes_pedidos SET novedades_at = now(), novedades_texto = $2
         WHERE enlace_hash = $1 AND novedades_at IS NULL`,
        [huella(enlace), NOVEDADES.version],
      );
    else
      await this.db.pool.query(
        `UPDATE planes_pedidos SET novedades_at = NULL, novedades_texto = NULL
         WHERE lower(correo) = (SELECT lower(correo) FROM planes_pedidos WHERE enlace_hash = $1)`,
        [huella(enlace)],
      );
    return this.abrir(enlace);
  }

  /** Solo quien ha dado permiso, y mientras vale. A los demás no se les puede escribir. Cada dirección, una vez. */
  async interesados(): Promise<Interesado[]> {
    const { rows } = await this.db.pool.query<{ correo: string; plan: NombrePlan; novedades_at: Date }>(
      `SELECT * FROM (
         SELECT DISTINCT ON (lower(correo)) correo, plan, novedades_at FROM planes_pedidos
         WHERE novedades_at > now() - interval '12 months' ORDER BY lower(correo), novedades_at DESC
       ) cada_uno ORDER BY novedades_at DESC`,
    );
    return rows.map((r) => ({ correo: r.correo, plan: r.plan, desde: r.novedades_at.toISOString() }));
  }
}
