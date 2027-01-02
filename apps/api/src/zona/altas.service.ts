import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Parte, PerfilProveedor } from '@landu/core';
import { PerfilSchema, type AltaAcceso, type SolicitudAlta } from '@landu/contracts';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import type { Aviso } from './avisos';
import { AvisosService, ENLACE_MS, huella, secreto } from './avisos.service';
import { PERFIL } from './declarado';
import { transaccion } from './transaccion';

export const BIENVENIDA = {
  asunto: 'Ya puedes entrar en Landu',
  texto: 'Landu te ha dado acceso a tu zona: tus retos, propuestas, proyectos e incidencias, en un solo sitio.',
};

const ADMITIDA: Record<Parte, Omit<Aviso, 'para'>> = {
  cliente: {
    asunto: 'Ya puedes invitar a tu equipo',
    texto: 'Landu ha revisado tu cuenta. Desde hoy tu equipo puede entrar y proponer ideas.',
    ruta: 'perfil/equipo',
  },
  proveedor: {
    asunto: 'Ya puedes ver los retos',
    texto: 'Landu ha revisado tu cuenta. Desde hoy ves los retos que encajan contigo y puedes presentar tu solución.',
    ruta: 'retos',
  },
};

/** Quién entra: proveedores que lo piden desde la web y personas que da de alta Landu. */
@Injectable()
export class AltasService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(AvisosService) private readonly avisos: AvisosService,
  ) {}

  async pedir({ envioId, ...datos }: SolicitudAlta): Promise<void> {
    await transaccion(this.db, async (c) => {
      const { rowCount } = await c.query(
        'INSERT INTO solicitudes_alta (envio_id, datos) VALUES ($1, $2) ON CONFLICT (envio_id) DO NOTHING',
        [envioId, datos],
      );
      if (rowCount)
        await this.avisos.apuntar(c, [
          { para: 'landu', asunto: 'Un proveedor quiere entrar', texto: 'Revisa su solicitud en el panel.', ruta: '' },
        ]);
    });
    this.avisos.empezar();
  }

  async pendientes() {
    const { rows } = await this.db.pool.query<{
      id: string;
      recibida_at: Date;
      datos: SolicitudAlta;
    }>('SELECT id, recibida_at, datos FROM solicitudes_alta WHERE resuelta_at IS NULL ORDER BY recibida_at LIMIT 200');
    // Quien se ha registrado solo ya está dentro, sin ver retos. Al rechazarlo deja de tener quien entre.
    const registradas = await this.db.pool.query<{
      id: string;
      empresa: string;
      persona: string;
      correo: string;
      parte: Parte;
      perfil: PerfilProveedor | null;
      creada_at: Date;
    }>(
      `SELECT DISTINCT ON (e.id) e.id, e.parte, e.nombre AS empresa, p.nombre AS persona, p.correo, ${PERFIL} AS perfil, e.creada_at
       FROM empresas e JOIN personas p ON p.empresa_id = e.id AND p.firme WHERE e.por_revisar ORDER BY e.id, p.creada_at`,
    );
    const suyas = registradas.rows.map(({ creada_at, ...r }) => ({
      ...{ ...r, web: '', especialidad: '', registrada: true },
      recibidaAt: creada_at.toISOString(),
    }));
    const pedidas = rows.map(
      ({ id, recibida_at, datos: { empresa, persona, correo, web, especialidad, ...resto } }) => ({
        ...{ id, empresa, persona, correo, web, especialidad },
        // Las primeras solicitudes no preguntaban todo.
        perfil: PerfilSchema.safeParse(resto).data ?? null,
        parte: 'proveedor' as const,
        registrada: false,
        recibidaAt: recibida_at.toISOString(),
      }),
    );
    return [...pedidas, ...suyas].sort((a, b) => a.recibidaAt.localeCompare(b.recibidaAt));
  }

  /** A quien se registró solo se le quitan los límites, o se le cierra la puerta. */
  private async admitir(id: string, acepta: boolean): Promise<void> {
    await transaccion(this.db, async (c) => {
      const { rows } = await c.query<{ parte: Parte }>(
        `UPDATE empresas e SET por_revisar = NOT $2 WHERE id = $1 AND por_revisar
           AND EXISTS (SELECT 1 FROM personas p WHERE p.empresa_id = e.id AND p.firme) RETURNING parte`,
        [id, acepta],
      );
      if (!rows[0]) throw new NotFoundException();
      if (acepta) return this.avisos.apuntar(c, [{ para: { empresaId: id }, ...ADMITIDA[rows[0].parte] }]);
      await c.query('UPDATE personas SET baja_at = now() WHERE empresa_id = $1 AND baja_at IS NULL', [id]);
      await c.query('DELETE FROM sesiones WHERE empresa_id = $1', [id]);
      await c.query('UPDATE accesos SET usado_at = now() WHERE empresa_id = $1 AND usado_at IS NULL', [id]);
    });
    this.avisos.empezar();
  }

  /** Al aceptar se crea la empresa y se le manda su enlace. Al rechazar no se avisa: lo hace Landu a su manera. */
  async resolver(id: string, acepta: boolean): Promise<void> {
    const pedida = await this.db.pool.query('SELECT 1 FROM solicitudes_alta WHERE id = $1', [id]);
    if (!pedida.rowCount) return this.admitir(id, acepta);
    const correo = await transaccion(this.db, async (c) => {
      const { rows } = await c.query<{ datos: SolicitudAlta }>(
        'SELECT datos FROM solicitudes_alta WHERE id = $1 AND resuelta_at IS NULL FOR UPDATE',
        [id],
      );
      const s = rows[0]?.datos;
      if (!s) throw new NotFoundException();
      let empresaId: string | null = null;
      if (acepta) {
        const nueva = await c.query<{ id: string }>(
          "INSERT INTO empresas (nombre, parte, perfil) VALUES ($1, 'proveedor', $2) RETURNING id",
          [s.empresa, PerfilSchema.safeParse(s).data ?? null],
        );
        empresaId = nueva.rows[0]!.id;
        const { rowCount } = await c.query(
          'INSERT INTO personas (empresa_id, nombre, correo) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [empresaId, s.persona, s.correo],
        );
        if (!rowCount) throw new ConflictException('Ese correo ya entra con otra empresa.');
      }
      await c.query('UPDATE solicitudes_alta SET resuelta_at = now(), empresa_id = $2 WHERE id = $1', [id, empresaId]);
      return acepta ? s.correo : null;
    });
    if (correo) await this.avisos.mandarEnlace({ correo }, BIENVENIDA.asunto, BIENVENIDA.texto);
  }

  /** Devuelve el enlace, que se enseña una vez: aquí solo queda su huella. Con correo, además se le manda. */
  async darAcceso(empresaId: string, { persona, correo }: AltaAcceso): Promise<{ enlace: string }> {
    const enlace = secreto();
    await transaccion(this.db, async (c) => {
      let personaId: string | null = null;
      if (correo) {
        // Quien recibe el acceso de Landu es responsable, aunque antes solo propusiera ideas o estuviera de baja.
        const alta = await c.query<{ id: string }>(
          `INSERT INTO personas (empresa_id, nombre, correo) SELECT id, $2, $3 FROM empresas WHERE id = $1
           ON CONFLICT (empresa_id, lower(correo)) DO UPDATE
             SET nombre = $2, papel = 'responsable', origen = 'landu', baja_at = NULL
           RETURNING id`,
          [empresaId, persona, correo],
        );
        personaId = alta.rows[0]?.id ?? null;
      }
      const { rowCount } = await c.query(
        `INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at, persona_id)
         SELECT $1, id, $3, $4, $5 FROM empresas WHERE id = $2`,
        [huella(enlace), empresaId, persona, new Date(Date.now() + ENLACE_MS), personaId],
      );
      if (!rowCount) throw new NotFoundException();
    }).catch((e: { code?: string }) => {
      if (e.code === '23505') throw new ConflictException('Ese correo ya entra con otra empresa.');
      throw e;
    });
    if (correo) await this.avisos.mandarEnlace({ correo }, BIENVENIDA.asunto, BIENVENIDA.texto);
    return { enlace };
  }
}
