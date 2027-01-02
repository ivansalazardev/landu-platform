import { Inject, Injectable } from '@nestjs/common';
import type { AltaReto } from '@landu/contracts';
import type {
  Autor,
  Candidato,
  Candidatura,
  Criterios,
  FichaReto,
  MensajeReto,
  Propuesta,
  PropuestaEnviada,
  RetoZona,
} from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { agrupar, transaccion } from './transaccion';

type Consulta = Pick<Conexion, 'query'>;
interface FilaReto {
  id: string;
  version: number;
  cliente_id: string;
  cliente: string;
  ficha: Omit<FichaReto, 'persona'>;
  persona: FichaReto['persona'];
  para_todos: boolean;
  criterios: Criterios;
  proponer_antes: string;
  estado: RetoZona['estado'];
  elegida_id: string | null;
  proyecto_id: string | null;
  motivo_cierre: string | null;
  creado_at: Date;
}
interface FilaCandidatura {
  id: string;
  reto_id: string;
  proveedor_id: string;
  proveedor: string;
  invitada: boolean;
  desde: Date;
  rechazo: Candidatura['rechazo'];
  retiradas: number;
  repreguntas: string[] | null;
}
interface FilaPropuesta {
  candidatura_id: string;
  vuelta: number;
  persona: string;
  at: Date;
  datos: Propuesta & { candidato?: Candidato | null };
  evaluacion: PropuestaEnviada['evaluacion'];
}
interface FilaMensaje {
  id: string;
  reto_id: string;
  candidatura_id: string | null;
  de: Autor;
  persona: string;
  texto: string;
  at: Date;
  paso: MensajeReto['paso'];
}

const fichaDe = (r: FichaReto): Omit<FichaReto, 'persona'> => ({
  titulo: r.titulo,
  descripcion: r.descripcion,
  alcance: r.alcance,
  sector: r.sector,
  zona: r.zona,
  presupuesto: r.presupuesto,
  requisitos: r.requisitos,
});

/** Lee y guarda retos completos, con todo. Qué puede ver cada uno lo deciden las vistas de `@landu/core`. */
@Injectable()
export class RetosRepo {
  constructor(@Inject(DB) private readonly db: DbConnection) {}

  todos(): Promise<RetoZona[]> {
    return this.leer(this.db.pool, 'TRUE', []);
  }
  deCliente(id: string): Promise<RetoZona[]> {
    return this.leer(this.db.pool, 'r.cliente_id = $1', [id]);
  }
  /** Los que puede llegar a ver: aquellos en los que ya está y los abiertos, que aún hay que mirar si le encajan. */
  deProveedor(id: string): Promise<RetoZona[]> {
    return this.leer(
      this.db.pool,
      `(r.estado = 'abierto' AND r.para_todos)
       OR EXISTS (SELECT 1 FROM candidaturas c WHERE c.reto_id = r.id AND c.proveedor_id = $1)`,
      [id],
    );
  }
  async uno(id: string, c: Consulta = this.db.pool): Promise<RetoZona | null> {
    return (await this.leer(c, 'r.id = $1', [id]))[0] ?? null;
  }

  async insertar(c: Consulta, a: AltaReto, clienteId: string, invitados: string[] = []): Promise<string> {
    const { rows } = await c.query<{ id: string }>(
      `INSERT INTO retos (entrante_id, cliente_id, ficha, para_todos, proponer_antes, criterios, persona)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [a.entranteId, clienteId, fichaDe(a.ficha), a.paraTodos, a.proponerAntes, a.criterios, a.ficha.persona],
    );
    // Los que ha elegido el cliente entre los que ya conoce.
    await c.query(
      `INSERT INTO candidaturas (id, reto_id, proveedor_id, invitada, desde)
       SELECT gen_random_uuid(), $1, id, TRUE, now() FROM empresas WHERE id = ANY($2) AND parte = 'proveedor'`,
      [rows[0]!.id, invitados],
    );
    return rows[0]!.id;
  }

  /** Bloquea el reto mientras se decide. */
  async cambiar(
    c: Conexion,
    id: string,
    cambio: (r: RetoZona) => RetoZona | Promise<RetoZona>,
  ): Promise<{ antes: RetoZona; despues: RetoZona } | null> {
    const { rowCount } = await c.query('SELECT 1 FROM retos WHERE id = $1 FOR UPDATE', [id]);
    if (!rowCount) return null;
    const antes = (await this.uno(id, c))!;
    const despues = await cambio(antes);
    await this.guardar(c, antes, despues);
    return { antes, despues };
  }
  async delProyecto(c: Consulta, proyectoId: string): Promise<string | null> {
    const { rows } = await c.query<{ id: string }>('SELECT id FROM retos WHERE proyecto_id = $1', [proyectoId]);
    return rows[0]?.id ?? null;
  }
  transaccion<T>(hacer: (c: Conexion) => Promise<T>): Promise<T> {
    return transaccion(this.db, hacer);
  }

  private async leer(c: Consulta, filtro: string, valores: unknown[]): Promise<RetoZona[]> {
    const { rows } = await c.query<FilaReto>(
      `SELECT r.*, r.proponer_antes::text AS proponer_antes, e.nombre AS cliente
       FROM retos r JOIN empresas e ON e.id = r.cliente_id WHERE ${filtro} ORDER BY r.creado_at DESC, r.id`,
      valores,
    );
    if (!rows.length) return [];
    const ids = [rows.map((r) => r.id)];
    const candidaturas = await c.query<FilaCandidatura>(
      `SELECT c.*, e.nombre AS proveedor FROM candidaturas c JOIN empresas e ON e.id = c.proveedor_id
       WHERE c.reto_id = ANY($1) ORDER BY c.orden`,
      ids,
    );
    const propuestas = await c.query<FilaPropuesta>(
      'SELECT * FROM propuestas WHERE candidatura_id = ANY($1) ORDER BY vuelta',
      [candidaturas.rows.map((x) => x.id)],
    );
    const mensajes = await c.query<FilaMensaje>(
      'SELECT * FROM reto_mensajes WHERE reto_id = ANY($1) ORDER BY orden',
      ids,
    );
    const suyas = agrupar(candidaturas.rows, (x) => x.reto_id);
    const versiones = agrupar(propuestas.rows, (x) => x.candidatura_id);
    const charla = agrupar(mensajes.rows, (x) => x.reto_id);
    return rows.map((r) => ({
      ...r.ficha,
      persona: r.persona,
      id: r.id,
      version: r.version,
      cliente: { id: r.cliente_id, nombre: r.cliente },
      creadoAt: r.creado_at.toISOString(),
      estado: r.estado,
      paraTodos: r.para_todos,
      criterios: r.criterios,
      proponerAntes: r.proponer_antes,
      candidaturas: suyas(r.id).map((x) => ({
        id: x.id,
        proveedor: { id: x.proveedor_id, nombre: x.proveedor },
        invitada: x.invitada,
        desde: x.desde.toISOString(),
        rechazo: x.rechazo,
        retiradas: x.retiradas,
        repreguntas: x.repreguntas,
        propuestas: versiones(x.id).map((p) => ({
          ...p.datos,
          vuelta: p.vuelta,
          persona: p.persona,
          at: p.at.toISOString(),
          evaluacion: p.evaluacion,
          // Las de antes no lo llevan.
          candidato: p.datos.candidato ?? null,
        })),
      })),
      mensajes: charla(r.id).map((m) => ({
        id: m.id,
        candidaturaId: m.candidatura_id,
        de: m.de,
        persona: m.persona,
        texto: m.texto,
        at: m.at.toISOString(),
        paso: m.paso,
      })),
      elegidaId: r.elegida_id,
      proyectoId: r.proyecto_id,
      motivoCierre: r.motivo_cierre,
    }));
  }

  /** De una propuesta enviada solo cambia la evaluación, y de un mensaje, si ha pasado. */
  private async guardar(c: Consulta, antes: RetoZona, r: RetoZona): Promise<void> {
    for (const x of r.candidaturas) {
      await c.query(
        `INSERT INTO candidaturas (id, reto_id, proveedor_id, invitada, desde, rechazo, retiradas, repreguntas)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET invitada = $4, rechazo = $6, retiradas = $7, repreguntas = $8`,
        [
          x.id,
          r.id,
          x.proveedor.id,
          x.invitada,
          x.desde,
          x.rechazo,
          x.retiradas,
          x.repreguntas && JSON.stringify(x.repreguntas),
        ],
      );
      const p = x.propuestas.at(-1);
      if (!p) continue;
      const { vuelta, persona, at, evaluacion, ...datos } = p;
      await c.query(
        `INSERT INTO propuestas (candidatura_id, vuelta, persona, at, datos, evaluacion) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (candidatura_id, vuelta) DO UPDATE SET evaluacion = $6`,
        [x.id, vuelta, persona, at, datos, evaluacion],
      );
    }
    await c.query(
      `UPDATE retos SET version = $2, ficha = $3, para_todos = $4, proponer_antes = $5, estado = $6, elegida_id = $7,
         proyecto_id = $8, motivo_cierre = $9, criterios = $10, persona = $11,
         cerrado_at = CASE WHEN $6 NOT IN ('elegido', 'cerrado') THEN NULL
           WHEN estado IN ('elegido', 'cerrado') THEN coalesce(cerrado_at, now()) ELSE now() END
       WHERE id = $1`,
      [
        r.id,
        r.version,
        fichaDe(r),
        r.paraTodos,
        r.proponerAntes,
        r.estado,
        r.elegidaId,
        r.proyectoId,
        r.motivoCierre,
        r.criterios,
        r.persona,
      ],
    );
    const previos = new Map(antes.mensajes.map((m) => [m.id, m.paso]));
    for (const m of r.mensajes.filter((x) => previos.get(x.id) !== x.paso)) {
      await c.query(
        `INSERT INTO reto_mensajes (id, reto_id, candidatura_id, de, persona, texto, at, paso)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO UPDATE SET paso = $8`,
        [m.id, r.id, m.candidaturaId, m.de, m.persona, m.texto, m.at, m.paso],
      );
    }
  }
}
