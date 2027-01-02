import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { NuevaPersona, PersonasZona, PersonaZona, Yo } from '@landu/contracts';
import { dominioPropio, nombreDeCorreo, type Papel } from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { AvisosService } from './avisos.service';
import { transaccion } from './transaccion';

/** Quién entra por cada empresa cliente. Lo llevan sus responsables, sin pasar por Landu. */
@Injectable()
export class PersonasService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(AvisosService) private readonly avisos: AvisosService,
  ) {}

  async lista(yo: Yo): Promise<PersonasZona> {
    this.soloCliente(yo);
    const { rows } = await this.db.pool.query<Omit<PersonaZona, 'tu'>>(
      `SELECT id, nombre, correo, papel, NOT firme AS pendiente FROM personas
       WHERE empresa_id = $1 AND baja_at IS NULL AND (firme OR origen = 'empresa')
       ORDER BY papel DESC, nombre, id`,
      [yo.empresaId],
    );
    const empresa = await this.db.pool.query<{ dominio: string | null }>('SELECT dominio FROM empresas WHERE id = $1', [
      yo.empresaId,
    ]);
    return {
      personas: rows.map((p) => ({ ...p, tu: p.id === yo.personaId })),
      dominio: empresa.rows[0]!.dominio,
      dominioPosible: dominioPropio(rows.find((p) => p.id === yo.personaId)?.correo ?? ''),
      hayCorreo: this.avisos.hayCorreo,
    };
  }

  /**
   * Quien ya estuvo puede volver y a quien no ha entrado se le puede repetir. Que entre ya con otra empresa no se dice:
   * queda pendiente, como cualquiera que no contesta.
   */
  async invitar(yo: Yo, { nombre, correo, papel }: NuevaPersona): Promise<PersonasZona> {
    this.soloCliente(yo);
    this.revisada(yo);
    const { rows } = await this.db.pool.query<{ id: string }>(
      `INSERT INTO personas (empresa_id, nombre, correo, papel, origen) VALUES ($1, $2, $3, $4, 'empresa')
       ON CONFLICT (empresa_id, lower(correo)) DO UPDATE
         SET nombre = $2, papel = $4, origen = 'empresa', baja_at = NULL, entro_at = NULL WHERE NOT personas.firme
       RETURNING id`,
      [yo.empresaId, nombre, correo, papel],
    );
    if (!rows[0]) throw new ConflictException('Esa persona ya tiene acceso.');
    await this.avisos.mandarEnlace(
      { personaId: rows[0].id },
      `${yo.empresa} te invita a Landu`,
      papel === 'equipo'
        ? 'Aquí puedes proponer ideas para mejorar el trabajo de tu empresa y ver qué pasa con cada una.'
        : 'Ya puedes ver los retos y proyectos de tu empresa y decidir sobre las ideas de tu equipo.',
    );
    return this.lista(yo);
  }

  /** Siempre queda, al menos, un responsable que pueda entrar. */
  async cambiar(yo: Yo, id: string, papel: Papel | null): Promise<PersonasZona> {
    this.soloCliente(yo);
    if (id === yo.personaId) throw new ConflictException('Tu propio acceso lo tiene que cambiar otro responsable.');
    await transaccion(this.db, async (c) => {
      // De uno en uno por empresa: dos responsables que se quitan a la vez no la dejan sin ninguno.
      await c.query('SELECT 1 FROM empresas WHERE id = $1 FOR UPDATE', [yo.empresaId]);
      const { rows } = await c.query<{ id: string }>(
        "SELECT id FROM personas WHERE empresa_id = $1 AND papel = 'responsable' AND firme",
        [yo.empresaId],
      );
      if (yo.personaId && !rows.some((p) => p.id === yo.personaId)) throw new ForbiddenException();
      if (papel !== 'responsable' && rows.length === 1 && rows[0]!.id === id)
        throw new ConflictException('Es la única persona responsable. Antes, haz responsable a otra.');
      const { rowCount } = await c.query(
        `UPDATE personas SET papel = coalesce($3, papel), baja_at = CASE WHEN $3::text IS NULL THEN now() END
         WHERE id = $1 AND empresa_id = $2 AND baja_at IS NULL`,
        [id, yo.empresaId, papel],
      );
      if (!rowCount) throw new NotFoundException();
      if (!papel) await this.cerrar(c, id);
    });
    return this.lista(yo);
  }

  private async cerrar(c: Conexion, id: string): Promise<void> {
    await c.query('DELETE FROM sesiones WHERE persona_id = $1', [id]);
    await c.query('UPDATE accesos SET usado_at = now() WHERE persona_id = $1 AND usado_at IS NULL', [id]);
    await c.query('DELETE FROM avisos WHERE persona_id = $1 AND enviado_at IS NULL', [id]);
    await c.query('UPDATE conexiones SET quitada_at = now() WHERE persona_id = $1 AND quitada_at IS NULL', [id]);
  }

  /** Solo el dominio del correo de quien lo activa: nadie abre la puerta a los de otra empresa. */
  async compartirDominio(yo: Yo, activo: boolean): Promise<PersonasZona> {
    this.revisada(yo);
    const { dominioPosible } = await this.lista(yo);
    if (activo && !dominioPosible)
      throw new ConflictException('Hace falta entrar con un correo de vuestra empresa, no con uno personal.');
    const ocupado = await this.db.pool
      .query('UPDATE empresas SET dominio = $2 WHERE id = $1', [yo.empresaId, activo ? dominioPosible : null])
      .then(
        () => false,
        (e: { code?: string }) => {
          if (e.code === '23505') return true;
          throw e;
        },
      );
    if (ocupado) throw new ConflictException('Otra empresa ya usa ese dominio en Landu. Escríbenos y lo miramos.');
    return this.lista(yo);
  }

  /**
   * A quien pide el enlace con un correo de una empresa que lo ha permitido se le apunta, pero no entra en su equipo
   * hasta que abre el enlace: cualquiera puede escribir un correo que no es suyo.
   */
  async admitir(correo: string): Promise<void> {
    const dominio = dominioPropio(correo);
    if (!dominio) return;
    // Lo que nadie ha abierto en un mes se borra: ni sirve ni hay por qué guardarlo.
    await this.db.pool.query(
      `WITH viejas AS (
         SELECT id FROM personas WHERE origen = 'dominio' AND entro_at IS NULL AND baja_at IS NULL
           AND creada_at < now() - interval '30 days' FOR UPDATE SKIP LOCKED
       ), a AS (DELETE FROM avisos WHERE persona_id IN (SELECT id FROM viejas)),
       b AS (DELETE FROM accesos WHERE persona_id IN (SELECT id FROM viejas))
       DELETE FROM personas WHERE id IN (SELECT id FROM viejas)`,
    );
    await this.db.pool.query(
      `INSERT INTO personas (empresa_id, nombre, correo, papel, origen)
       SELECT e.id, $2, $3, 'equipo', 'dominio' FROM empresas e WHERE e.dominio = $1 AND e.parte = 'cliente'
         AND NOT EXISTS (SELECT 1 FROM personas p WHERE p.firme AND lower(p.correo) = lower($3))
       ON CONFLICT DO NOTHING`,
      [dominio, nombreDeCorreo(correo), correo],
    );
  }

  /**
   * Quien se registra solo elige el nombre de su empresa. Sin que nadie lo mire, no sale en correos a otros ni se queda
   * con el dominio de una empresa que quizá no lleva.
   */
  private revisada(yo: Yo): void {
    if (yo.enRevision)
      throw new ConflictException('Estamos revisando tu cuenta. En cuanto acabemos podrás invitar a tu equipo.');
  }

  private soloCliente(yo: Yo): void {
    if (yo.parte !== 'cliente') throw new NotFoundException();
  }
}
