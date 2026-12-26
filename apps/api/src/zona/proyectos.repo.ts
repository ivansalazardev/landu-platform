import { Inject, Injectable } from '@nestjs/common';
import type { AltaProyecto } from '@landu/contracts';
import type { Entrega, Envio, Firma, Incidencia, Mensaje, Parte, Proyecto, Valoracion } from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';

type Consulta = Pick<Conexion, 'query'>;
const iso = (d: Date) => d.toISOString();
const isoONada = (d: Date | null) => d?.toISOString() ?? null;

interface FilaProyecto {
  id: string;
  version: number;
  titulo: string;
  resumen: string;
  condiciones: string;
  cliente_id: string;
  cliente: string;
  proveedor_id: string;
  proveedor: string;
  creado_at: Date;
  firma_cliente: Firma | null;
  firma_proveedor: Firma | null;
}
type FilaEntrega = Omit<Entrega, 'importeCent' | 'envios'> & { proyecto_id: string; importe_cent: string };
interface FilaEnvio {
  entrega_id: string;
  vuelta: number;
  evidencias: string[];
  enviado_at: Date;
  revisar_antes: Date;
  revisado_at: Date | null;
  revisado_por: string | null;
  motivo: string | null;
}
interface FilaIncidencia extends Pick<
  Incidencia,
  'id' | 'de' | 'tipo' | 'urgente' | 'estado' | 'medida' | 'responsable'
> {
  proyecto_id: string;
  entrega_id: string | null;
  abierta_at: Date;
  responder_antes: Date;
  respondida_at: Date | null;
  mediada_at: Date | null;
  cerrada_at: Date | null;
  acepta_cliente: boolean;
  acepta_proveedor: boolean;
}
type FilaMensaje = Omit<Mensaje, 'at' | 'incidenciaId'> & {
  proyecto_id: string;
  incidencia_id: string | null;
  at: Date;
};
type FilaValoracion = Omit<Valoracion, 'at'> & { proyecto_id: string; de: Parte; at: Date };

function agrupar<T>(filas: T[], clave: (f: T) => string): (id: string) => T[] {
  const mapa = new Map<string, T[]>();
  for (const f of filas) {
    const lista = mapa.get(clave(f));
    if (lista) lista.push(f);
    else mapa.set(clave(f), [f]);
  }
  return (id) => mapa.get(id) ?? [];
}

/** Lee y guarda proyectos completos. No decide nada: las reglas están en `@landu/core`. */
@Injectable()
export class ProyectosRepo {
  constructor(@Inject(DB) private readonly db: DbConnection) {}

  /** Los de esas empresas, en cualquiera de los dos papeles. */
  deEmpresas(ids: string[]): Promise<Proyecto[]> {
    return this.leer(this.db.pool, 'p.cliente_id = ANY($1) OR p.proveedor_id = ANY($1)', [ids]);
  }

  todos(): Promise<Proyecto[]> {
    return this.leer(this.db.pool, 'TRUE', []);
  }

  async uno(id: string): Promise<Proyecto | null> {
    return (await this.leer(this.db.pool, 'p.id = $1', [id]))[0] ?? null;
  }

  async crear(alta: AltaProyecto): Promise<string> {
    return this.transaccion(async (c) => {
      const { rows } = await c.query<{ id: string }>(
        `INSERT INTO proyectos (titulo, resumen, condiciones, cliente_id, proveedor_id)
         SELECT $1, $2, $3, a.id, b.id FROM empresas a, empresas b
         WHERE a.id = $4 AND a.parte = 'cliente' AND b.id = $5 AND b.parte = 'proveedor' RETURNING id`,
        [alta.titulo, alta.resumen, alta.condiciones, alta.clienteId, alta.proveedorId],
      );
      const id = rows[0]?.id;
      if (!id) return '';
      for (const [orden, e] of alta.entregas.entries()) {
        await c.query(
          'INSERT INTO entregas (proyecto_id, orden, titulo, importe_cent, vence, criterios) VALUES ($1, $2, $3, $4, $5, $6)',
          [id, orden, e.titulo, e.importeCent, e.vence, JSON.stringify(e.criterios)],
        );
      }
      return id;
    });
  }

  /** Bloquea el proyecto mientras se decide: dos acciones a la vez se aplican una detrás de otra. */
  cambiar(id: string, cambio: (p: Proyecto) => Proyecto): Promise<Proyecto | null> {
    return this.transaccion(async (c) => {
      const { rowCount } = await c.query('SELECT 1 FROM proyectos WHERE id = $1 FOR UPDATE', [id]);
      if (!rowCount) return null;
      const antes = (await this.leer(c, 'p.id = $1', [id]))[0]!;
      const despues = cambio(antes);
      await this.guardar(c, antes, despues);
      return despues;
    });
  }

  private async transaccion<T>(hacer: (c: Conexion) => Promise<T>): Promise<T> {
    const c = await this.db.pool.connect();
    // Mientras está reservada, un corte de la base de datos avisa aquí; sin esto, tiraría el servicio.
    let corte: Error | undefined;
    const alCortarse = (e: Error) => (corte = e);
    c.on('error', alCortarse);
    try {
      await c.query('BEGIN');
      const r = await hacer(c);
      await c.query('COMMIT');
      return r;
    } catch (e) {
      await c.query('ROLLBACK').catch((error: Error) => (corte = error));
      throw e;
    } finally {
      c.off('error', alCortarse);
      c.release(corte);
    }
  }

  private async leer(c: Consulta, filtro: string, valores: unknown[]): Promise<Proyecto[]> {
    const { rows } = await c.query<FilaProyecto>(
      `SELECT p.*, a.nombre AS cliente, b.nombre AS proveedor
       FROM proyectos p JOIN empresas a ON a.id = p.cliente_id JOIN empresas b ON b.id = p.proveedor_id
       WHERE ${filtro} ORDER BY p.creado_at DESC, p.id`,
      valores,
    );
    if (!rows.length) return [];
    const ids = [rows.map((r) => r.id)];
    // Una detrás de otra: dentro de una transacción comparten conexión.
    const entregas = await c.query<FilaEntrega>(
      `SELECT id, proyecto_id, titulo, importe_cent, vence::text AS vence, criterios, estado
       FROM entregas WHERE proyecto_id = ANY($1) ORDER BY orden`,
      ids,
    );
    const envios = await c.query<FilaEnvio>('SELECT * FROM envios WHERE entrega_id = ANY($1) ORDER BY vuelta', [
      entregas.rows.map((e) => e.id),
    ]);
    const incidencias = await c.query<FilaIncidencia>(
      'SELECT * FROM incidencias WHERE proyecto_id = ANY($1) ORDER BY abierta_at, id',
      ids,
    );
    const mensajes = await c.query<FilaMensaje>(
      'SELECT * FROM mensajes WHERE proyecto_id = ANY($1) ORDER BY orden',
      ids,
    );
    const valoraciones = await c.query<FilaValoracion>('SELECT * FROM valoraciones WHERE proyecto_id = ANY($1)', ids);

    const enviosDe = agrupar(envios.rows, (f) => f.entrega_id);
    const entregasDe = agrupar(entregas.rows, (f) => f.proyecto_id);
    const incidenciasDe = agrupar(incidencias.rows, (f) => f.proyecto_id);
    const mensajesDe = agrupar(mensajes.rows, (f) => f.proyecto_id);
    const valoracionesDe = agrupar(valoraciones.rows, (f) => f.proyecto_id);
    return rows.map((r) => {
      const valoracion = (de: Parte): Valoracion | null => {
        const v = valoracionesDe(r.id).find((x) => x.de === de);
        return v ? { puntos: v.puntos, repetiria: v.repetiria, comentario: v.comentario, at: iso(v.at) } : null;
      };
      return {
        id: r.id,
        version: r.version,
        titulo: r.titulo,
        resumen: r.resumen,
        condiciones: r.condiciones,
        cliente: { id: r.cliente_id, nombre: r.cliente },
        proveedor: { id: r.proveedor_id, nombre: r.proveedor },
        creadoAt: iso(r.creado_at),
        firmas: { cliente: r.firma_cliente, proveedor: r.firma_proveedor },
        entregas: entregasDe(r.id).map((e) => ({
          id: e.id,
          titulo: e.titulo,
          importeCent: Number(e.importe_cent),
          vence: e.vence,
          criterios: e.criterios,
          estado: e.estado,
          envios: enviosDe(e.id).map((v): Envio => ({
            vuelta: v.vuelta,
            evidencias: v.evidencias,
            enviadoAt: iso(v.enviado_at),
            revisarAntes: iso(v.revisar_antes),
            revisadoAt: isoONada(v.revisado_at),
            revisadoPor: v.revisado_por,
            motivo: v.motivo,
          })),
        })),
        incidencias: incidenciasDe(r.id).map((i) => ({
          id: i.id,
          de: i.de,
          tipo: i.tipo,
          entregaId: i.entrega_id,
          urgente: i.urgente,
          estado: i.estado,
          abiertaAt: iso(i.abierta_at),
          responderAntes: iso(i.responder_antes),
          respondidaAt: isoONada(i.respondida_at),
          mediadaAt: isoONada(i.mediada_at),
          cerradaAt: isoONada(i.cerrada_at),
          medida: i.medida,
          acepta: { cliente: i.acepta_cliente, proveedor: i.acepta_proveedor },
          responsable: i.responsable,
        })),
        mensajes: mensajesDe(r.id).map((m) => ({
          id: m.id,
          incidenciaId: m.incidencia_id,
          de: m.de,
          persona: m.persona,
          texto: m.texto,
          at: iso(m.at),
        })),
        valoraciones: { cliente: valoracion('cliente'), proveedor: valoracion('proveedor') },
      };
    });
  }

  /** Escribe solo lo que puede cambiar. Lo acordado (importes, fechas, condiciones) nunca se reescribe. */
  private async guardar(c: Consulta, antes: Proyecto, p: Proyecto): Promise<void> {
    const previos = new Map<string, string>();
    for (const x of [...antes.entregas, ...antes.incidencias]) previos.set(x.id, JSON.stringify(x));
    const cambia = (x: { id: string }) => previos.get(x.id) !== JSON.stringify(x);

    await c.query('UPDATE proyectos SET version = $2, firma_cliente = $3, firma_proveedor = $4 WHERE id = $1', [
      p.id,
      p.version,
      p.firmas.cliente,
      p.firmas.proveedor,
    ]);
    for (const e of p.entregas.filter(cambia)) {
      await c.query('UPDATE entregas SET estado = $2 WHERE id = $1', [e.id, e.estado]);
      const v = e.envios.at(-1);
      if (v)
        await c.query(
          `INSERT INTO envios (entrega_id, vuelta, evidencias, enviado_at, revisar_antes, revisado_at, revisado_por, motivo)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (entrega_id, vuelta) DO UPDATE SET revisado_at = $6, revisado_por = $7, motivo = $8`,
          [
            e.id,
            v.vuelta,
            JSON.stringify(v.evidencias),
            v.enviadoAt,
            v.revisarAntes,
            v.revisadoAt,
            v.revisadoPor,
            v.motivo,
          ],
        );
    }
    for (const i of p.incidencias.filter(cambia)) {
      await c.query(
        `INSERT INTO incidencias (id, proyecto_id, entrega_id, de, tipo, urgente, estado, abierta_at, responder_antes,
           respondida_at, mediada_at, cerrada_at, medida, acepta_cliente, acepta_proveedor, responsable)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO UPDATE SET estado = $7, respondida_at = $10, mediada_at = $11, cerrada_at = $12,
           medida = $13, acepta_cliente = $14, acepta_proveedor = $15, responsable = $16`,
        [
          i.id,
          p.id,
          i.entregaId,
          i.de,
          i.tipo,
          i.urgente,
          i.estado,
          i.abiertaAt,
          i.responderAntes,
          i.respondidaAt,
          i.mediadaAt,
          i.cerradaAt,
          i.medida,
          i.acepta.cliente,
          i.acepta.proveedor,
          i.responsable,
        ],
      );
    }
    for (const m of p.mensajes.slice(antes.mensajes.length)) {
      await c.query(
        'INSERT INTO mensajes (id, proyecto_id, incidencia_id, de, persona, texto, at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [m.id, p.id, m.incidenciaId, m.de, m.persona, m.texto, m.at],
      );
    }
    for (const de of ['cliente', 'proveedor'] as const) {
      const v = p.valoraciones[de];
      if (v && !antes.valoraciones[de])
        await c.query(
          'INSERT INTO valoraciones (proyecto_id, de, puntos, repetiria, comentario, at) VALUES ($1, $2, $3, $4, $5, $6)',
          [p.id, de, JSON.stringify(v.puntos), v.repetiria, v.comentario, v.at],
        );
    }
  }
}
