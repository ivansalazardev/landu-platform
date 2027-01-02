import { Inject, Injectable, Logger } from '@nestjs/common';
import { calcularCosteAnual, CIFRAS_POR_TIPO } from '@landu/core';
import type { Busqueda } from '@landu/core';
import type { RetoEntrante } from '@landu/contracts';
import type { Conexion, DbConnection } from '@landu/db';
import {
  CONFIRMACION,
  CONFIRMACIONES_AL_DIA,
  CONFIRMACIONES_EN_TOTAL,
  redactarAviso,
  type EnviarAviso,
} from './correo';
import { transaccion } from '../zona/transaccion';

export const DB = Symbol('DB');
export const ENVIAR_AVISO = Symbol('ENVIAR_AVISO');
export const WEB_URL = Symbol('WEB_URL');

/** Lo que lleva de más un reto que viene de la zona. */
export interface DeCliente {
  clienteId: string;
  titulo: string;
  alcance: string;
  /** Con qué condiciones quiere que se busque. */
  busqueda: Busqueda;
}

@Injectable()
export class RetosService {
  private readonly log = new Logger('Retos');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ENVIAR_AVISO) private readonly enviarAviso: EnviarAviso | null,
    @Inject(WEB_URL) private readonly web: string,
  ) {}

  /** Guarda el reto y apunta la confirmación a quien lo envía. Repetir el mismo envío no duplica nada. */
  async guardar(entrada: RetoEntrante): Promise<void> {
    const { envioId, ...reto } = entrada;
    const claves: readonly string[] = CIFRAS_POR_TIPO[reto.problema];
    const cifras = Object.fromEntries(Object.entries(reto.cifras).filter(([clave]) => claves.includes(clave)));
    // El coste se vuelve a calcular aquí: el que manda el navegador no se da por bueno.
    const datos = { ...reto, cifras, costeAnualEur: calcularCosteAnual(reto.problema, cifras) };
    await transaccion(this.db, async (c) => {
      const { rows } = await c.query<{ id: string }>(
        `INSERT INTO retos_entrantes (envio_id, problema, datos) VALUES ($1, $2, $3)
         ON CONFLICT (envio_id) DO NOTHING RETURNING id`,
        [envioId, reto.problema, JSON.stringify(datos)],
      );
      // Sin correo configurado no se apunta: el día que se configure saldrían todas de golpe.
      if (rows[0] && this.enviarAviso) await this.confirmar(c, rows[0].id, reto.email);
    });
  }

  /** Si se pasa de los topes, el reto se guarda igual y no sale la confirmación. */
  private async confirmar(c: Pick<Conexion, 'query'>, id: string, email: string): Promise<void> {
    // De una en una: varias a la vez no se saltan los topes.
    await c.query("SELECT pg_advisory_xact_lock(hashtext('confirmar_reto'))");
    // «ana+algo@…» llega al mismo buzón que «ana@…».
    const buzon = (campo: string) => `lower(regexp_replace(${campo}, '[+][^@]*@', '@'))`;
    await c.query(
      `INSERT INTO avisos (entrante_id, da_acceso, asunto, texto, ruta)
       SELECT $1, FALSE, $2, $3, $4 FROM (
         SELECT count(*) AS todas, count(*) FILTER (WHERE ${buzon("r.datos->>'email'")} = ${buzon('$5::text')}) AS suyas
         FROM avisos a JOIN retos_entrantes r ON r.id = a.entrante_id WHERE a.creado_at > now() - interval '1 day'
       ) hoy WHERE suyas < $6 AND todas < $7`,
      [
        ...[id, CONFIRMACION.asunto, CONFIRMACION.texto, CONFIRMACION.ruta],
        ...[email, CONFIRMACIONES_AL_DIA, CONFIRMACIONES_EN_TOTAL],
      ],
    );
  }

  /** Una idea que aprueba un cliente en su zona. Lo que no ha dicho se queda sin contestar. */
  async guardarDeCliente(
    c: Pick<Conexion, 'query'>,
    datos: Pick<RetoEntrante, 'empresa' | 'nombre' | 'email' | 'descripcion' | 'sector' | 'provincia' | 'presupuesto'> &
      DeCliente,
  ): Promise<string> {
    const vacio: Omit<RetoEntrante, 'envioId' | keyof typeof datos> = {
      problema: 'otro',
      intentos: '',
      cifras: {},
      costeAnualEur: null,
      quienDecide: '',
      fechaDecision: '',
      plantilla: '',
      yaComprometido: '',
      telefono: '',
      aceptaContacto: true,
    };
    const { rows } = await c.query<{ id: string }>(
      'INSERT INTO retos_entrantes (envio_id, problema, datos) VALUES (gen_random_uuid(), $1, $2) RETURNING id',
      [vacio.problema, JSON.stringify({ ...vacio, ...datos })],
    );
    return rows[0]!.id;
  }

  /**
   * Avisa de los retos que aún no se han avisado. Un fallo del correo no pierde el reto:
   * queda pendiente y se reintenta. Dos servidores a la vez no avisan dos veces del mismo.
   */
  async avisarPendientes(): Promise<number> {
    if (!this.enviarAviso) return 0;
    let avisados = 0;
    for (;;) {
      const cliente = await this.db.pool.connect();
      try {
        await cliente.query('BEGIN');
        const { rows } = await cliente.query<{ id: string; recibido_at: Date; datos: RetoEntrante }>(
          `SELECT id, recibido_at, datos FROM retos_entrantes WHERE aviso_enviado_at IS NULL
           ORDER BY recibido_at LIMIT 1 FOR UPDATE SKIP LOCKED`,
        );
        const fila = rows[0];
        if (!fila) {
          await cliente.query('ROLLBACK');
          return avisados;
        }
        await this.enviarAviso(redactarAviso(fila.datos, fila.recibido_at, this.web));
        await cliente.query('UPDATE retos_entrantes SET aviso_enviado_at = now() WHERE id = $1', [fila.id]);
        await cliente.query('COMMIT');
        avisados += 1;
      } catch (e) {
        await cliente.query('ROLLBACK').catch(() => undefined);
        // Sin datos del reto en el registro.
        this.log.error(`No se ha podido enviar un aviso: ${(e as { code?: string }).code ?? 'error'}`);
        return avisados;
      } finally {
        cliente.release();
      }
    }
  }
}
