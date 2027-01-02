import { createHash } from 'node:crypto';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { NuevaIdea, PeticionIdea, RetoEntrante, Yo } from '@landu/contracts';
import {
  actuarIdea,
  admiteMaterial,
  puedeQuitarArchivo,
  puedeVerIdea,
  ReglaError,
  type AccionIdea,
  type Archivo,
  type Busqueda,
  type EstadoReto,
  type Idea,
  type MensajeIdea,
  type OrigenIdea,
  type QuienIdea,
  type TextoIdea,
} from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB, RetosService } from '../retos/retos.service';
import type { Readable } from 'node:stream';
import { ArchivosService, type Abierto } from './archivos.service';
import type { Aviso } from './avisos';
import { AvisosService } from './avisos.service';
import { agrupar, transaccion } from './transaccion';

/** De sobra para una persona; evita que un programa descontrolado llene la lista. */
export const IDEAS_AL_DIA = 20;
/** Una conversación, no un chat sin fin. */
export const MENSAJES_POR_IDEA = 200;
interface Fila {
  id: string;
  version: number;
  titulo: string;
  descripcion: string;
  alcance: string;
  estado: Idea['estado'];
  origen: OrigenIdea;
  autor_id: string | null;
  autor: string;
  creada_at: Date;
  pasos: Idea['pasos'];
  busqueda: Busqueda | null;
  reto_id: string | null;
  reto_estado: EstadoReto | null;
  archivada: boolean;
}
type Alta = TextoIdea & { envioId: string; origen: OrigenIdea; aceptar: boolean };

const deFila = (f: Fila, mensajes: MensajeIdea[], archivos: Archivo[]): Idea => ({
  id: f.id,
  version: f.version,
  titulo: f.titulo,
  descripcion: f.descripcion,
  alcance: f.alcance,
  estado: f.estado,
  origen: f.origen,
  autor: { id: f.autor_id, nombre: f.autor },
  at: f.creada_at.toISOString(),
  pasos: f.pasos,
  mensajes,
  archivos,
  busqueda: f.busqueda,
  reto: f.reto_id ? { id: f.reto_id, estado: f.reto_estado! } : null,
  archivada: f.archivada,
});
const quien = (yo: Yo): QuienIdea => ({ id: yo.personaId, papel: yo.papel });
const DECIDIDA: Partial<Record<AccionIdea['tipo'], string>> = {
  aceptar: 'Han aceptado tu idea',
  buscar: 'Vuestra empresa busca quien resuelva tu idea',
  interna: 'Vuestra empresa va a resolver tu idea',
  resolver: 'Tu idea ya está resuelta',
  descartar: 'Tu idea no sigue adelante',
};

/** Lo que propone cualquiera de una empresa cliente y lo que deciden sus responsables. */
@Injectable()
export class IdeasService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(RetosService) private readonly entrantes: RetosService,
    @Inject(ArchivosService) private readonly archivos: ArchivosService,
  ) {}

  /** Un responsable ve todas las de su empresa; los demás, las suyas. */
  async lista(yo: Yo): Promise<Idea[]> {
    this.soloCliente(yo);
    return this.leer(this.db.pool, 'i.empresa_id = $1 AND ($2 OR i.autor_id = $3)', [
      yo.empresaId,
      yo.papel === 'responsable',
      yo.personaId,
    ]);
  }

  /** Las últimas que ha propuesto quien pregunta. */
  async suyas(yo: Yo): Promise<Idea[]> {
    this.soloCliente(yo);
    return this.leer(this.db.pool, 'i.empresa_id = $1 AND i.autor_id = $2', [yo.empresaId, yo.personaId]);
  }

  async una(yo: Yo, id: string): Promise<Idea> {
    this.soloCliente(yo);
    return this.suya(this.db.pool, yo, id);
  }

  crear(yo: Yo, { envioId, origen, aceptar, ...texto }: NuevaIdea): Promise<Idea> {
    return this.guardar(yo, { ...texto, envioId, origen, aceptar });
  }

  /** Desde Claude o ChatGPT: si la herramienta se repite con lo mismo, es la misma idea. */
  proponer(yo: Yo, texto: TextoIdea): Promise<Idea> {
    const h = createHash('sha256')
      .update(JSON.stringify([yo.personaId, texto]))
      .digest('hex');
    const envioId = `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
    return this.guardar(yo, { ...texto, envioId, origen: 'conexion', aceptar: false });
  }

  private async guardar(yo: Yo, a: Alta): Promise<Idea> {
    this.soloCliente(yo);
    const id = await this.enTransaccion(async (c) => {
      // De una en una por empresa: dos a la vez no se saltan el tope ni duplican.
      await c.query('SELECT 1 FROM empresas WHERE id = $1 FOR UPDATE', [yo.empresaId]);
      const previa = await c.query<{ id: string }>('SELECT id FROM ideas WHERE empresa_id = $1 AND envio_id = $2', [
        yo.empresaId,
        a.envioId,
      ]);
      if (previa.rows[0]) return this.repetida(c, yo, previa.rows[0].id, a);
      const { rows } = await c.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM ideas WHERE empresa_id = $1 AND autor_id IS NOT DISTINCT FROM $2 AND autor = $3
           AND creada_at > now() - interval '1 day'`,
        [yo.empresaId, yo.personaId, yo.persona],
      );
      if (rows[0]!.n >= IDEAS_AL_DIA)
        throw new ConflictException(`Hoy ya has propuesto ${IDEAS_AL_DIA} ideas. Mañana puedes seguir.`);
      const nueva = await c.query<{ id: string }>(
        `INSERT INTO ideas (empresa_id, envio_id, autor_id, autor, titulo, descripcion, alcance, origen)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [yo.empresaId, a.envioId, yo.personaId, yo.persona, a.titulo, a.descripcion, a.alcance, a.origen],
      );
      if (a.aceptar) await this.aplicar(c, yo, await this.suya(c, yo, nueva.rows[0]!.id), { tipo: 'aceptar' });
      else if (yo.papel === 'equipo')
        await this.avisos.apuntar(c, [
          {
            para: { empresaId: yo.empresaId },
            asunto: 'Hay ideas nuevas de tu equipo',
            texto: 'Alguien de tu empresa ha propuesto una idea y espera una decisión.',
            ruta: 'ideas',
            unaVezAlDia: true,
            tipo: 'ideas',
          },
        ]);
      return nueva.rows[0]!.id;
    });
    return this.una(yo, id);
  }

  /**
   * El mismo formulario otra vez, porque la respuesta se perdió. Si entretanto lo ha corregido o ahora quiere darla por
   * aceptada, vale lo último. Nunca se contesta que está aceptada si no lo está.
   */
  private async repetida(c: Conexion, yo: Yo, id: string, { aceptar, envioId: _, origen, ...texto }: Alta) {
    await c.query('SELECT 1 FROM ideas WHERE id = $1 FOR UPDATE', [id]);
    let i = await this.suya(c, yo, id);
    if (origen === 'conexion') return id;
    const igual = i.titulo === texto.titulo && i.descripcion === texto.descripcion && i.alcance === texto.alcance;
    const aceptada = ['aceptada', 'interna', 'enviada'].includes(i.estado);
    if (igual && (!aceptar || aceptada)) return id;
    if (i.estado !== 'recibida' || i.autor.id !== yo.personaId || i.pasos.length)
      throw new ConflictException('Esta idea ya estaba guardada y ha cambiado. Ábrela en Ideas.');
    if (!igual) {
      await this.aplicar(c, yo, i, { tipo: 'mejorar', ...texto });
      i = await this.suya(c, yo, id);
    }
    if (aceptar) await this.aplicar(c, yo, i, { tipo: 'aceptar' });
    return id;
  }

  async actuar(yo: Yo, id: string, { version, accion }: PeticionIdea): Promise<Idea> {
    this.soloCliente(yo);
    await this.enTransaccion(async (c) => {
      await c.query('SELECT 1 FROM ideas WHERE id = $1 FOR UPDATE', [id]);
      const antes = await this.suya(c, yo, id);
      if (antes.version !== version)
        throw new ConflictException('La idea ha cambiado mientras la mirabas. Revísala y vuelve a intentarlo.');
      await this.aplicar(c, yo, antes, accion);
    });
    return this.una(yo, id);
  }

  private async aplicar(c: Conexion, yo: Yo, antes: Idea, accion: AccionIdea): Promise<void> {
    const i = actuarIdea(antes, quien(yo), accion, { persona: yo.persona, ahora: new Date() });
    let entranteId: string | null = null;
    if (accion.tipo === 'buscar') {
      const { sector, provincia, presupuesto } = accion.busqueda;
      await this.conocidos(c, yo, accion.busqueda.invitados);
      const { rows } = await c.query<{ correo: string }>('SELECT correo FROM personas WHERE id = $1', [yo.personaId]);
      entranteId = await this.entrantes.guardarDeCliente(c, {
        clienteId: yo.empresaId,
        empresa: yo.empresa,
        // Quien responde ante Landu es quien lo encarga, no quien tuvo la idea.
        nombre: yo.persona,
        email: rows[0]?.correo ?? '',
        titulo: i.titulo,
        descripcion: i.descripcion,
        alcance: i.alcance,
        sector: sector as RetoEntrante['sector'],
        provincia,
        presupuesto: presupuesto as RetoEntrante['presupuesto'],
        busqueda: i.busqueda!,
      });
    }
    await c.query(
      `UPDATE ideas SET version = $2, titulo = $3, descripcion = $4, alcance = $5, estado = $6, pasos = $7,
         entrante_id = CASE WHEN $6 IN ('recibida', 'aceptada') THEN NULL ELSE coalesce($8, entrante_id) END,
         busqueda = $9 WHERE id = $1`,
      [i.id, i.version, i.titulo, i.descripcion, i.alcance, i.estado, JSON.stringify(i.pasos), entranteId, i.busqueda],
    );
    const asunto = DECIDIDA[accion.tipo];
    if (asunto && i.autor.id && i.autor.id !== yo.personaId) {
      const aviso: Aviso = {
        para: { personaId: i.autor.id },
        asunto,
        texto: `Idea «${i.titulo}».${i.pasos.at(-1)?.nota ? ' Dentro te contamos más.' : ''}`,
        ruta: `ideas/${i.id}`,
        tipo: 'ideas',
      };
      await this.avisos.apuntar(c, [aviso]);
    }
  }

  /** Solo puede elegir a proveedores con los que ya ha trabajado: de los demás no sabe ni que existen. */
  private async conocidos(c: Conexion, yo: Yo, ids: string[]): Promise<void> {
    const { rowCount } = await c.query(
      'SELECT DISTINCT proveedor_id FROM proyectos WHERE cliente_id = $1 AND proveedor_id = ANY($2)',
      [yo.empresaId, ids],
    );
    if (rowCount !== new Set(ids).size)
      throw new ConflictException('Solo puedes elegir proveedores con los que ya has trabajado.');
  }

  /** Preguntar y contestar para desarrollarla. Avisa a la otra parte. */
  async conversar(yo: Yo, id: string, texto: string): Promise<Idea> {
    this.soloCliente(yo);
    await this.enTransaccion(async (c) => {
      await c.query('SELECT 1 FROM ideas WHERE id = $1 FOR UPDATE', [id]);
      const i = await this.viva(c, yo, id);
      if (i.mensajes.length >= MENSAJES_POR_IDEA)
        throw new ConflictException('Esta conversación ya es muy larga. Lleva lo importante al texto de la idea.');
      await c.query('INSERT INTO idea_mensajes (idea_id, autor_id, persona, texto) VALUES ($1, $2, $3, $4)', [
        id,
        yo.personaId,
        yo.persona,
        texto,
      ]);
      const suya = i.autor.id !== null && i.autor.id === yo.personaId;
      const aviso = {
        asunto: 'Te han escrito en una idea',
        texto: `Idea «${i.titulo}».`,
        ruta: `ideas/${id}`,
        tipo: 'mensajes' as const,
      };
      if (!suya && i.autor.id) await this.avisos.apuntar(c, [{ ...aviso, para: { personaId: i.autor.id } }]);
      if (suya && yo.papel === 'equipo')
        await this.avisos.apuntar(c, [{ ...aviso, para: { empresaId: yo.empresaId } }]);
      // Si la propuso un responsable, a quien le haya preguntado: los demás no están en la conversación.
      if (suya && yo.papel === 'responsable') {
        const otros = new Set(i.mensajes.flatMap((m) => (m.autorId && m.autorId !== yo.personaId ? [m.autorId] : [])));
        await this.avisos.apuntar(
          c,
          [...otros].map((personaId) => ({ ...aviso, para: { personaId } })),
        );
      }
    });
    return this.una(yo, id);
  }

  async adjuntar(yo: Yo, id: string, nombre: string, contenido: Readable, anunciado: number): Promise<Idea> {
    this.soloCliente(yo);
    await this.viva(this.db.pool, yo, id);
    await this.archivos.guardar(yo, id, nombre, contenido, anunciado, (hacer) =>
      this.enTransaccion(async (c) => {
        await hacer(c);
        await c.query('SELECT 1 FROM ideas WHERE id = $1 FOR UPDATE', [id]);
        // Subirlo ha podido tardar: se vuelve a mirar.
        const i = await this.viva(c, yo, id);
        if (i.estado === 'enviada')
          await this.avisos.apuntar(c, [
            { para: 'landu', asunto: 'Hay archivos nuevos en un reto', texto: `Reto «${i.titulo}».`, ruta: '' },
          ]);
      }),
    );
    return this.una(yo, id);
  }

  /** Lo quita quien lo añadió o un responsable. */
  async quitarArchivo(yo: Yo, id: string, archivoId: string): Promise<Idea> {
    this.soloCliente(yo);
    await this.enTransaccion(async (c) => {
      await c.query('SELECT 1 FROM ideas WHERE id = $1 FOR UPDATE', [id]);
      const i = await this.suya(c, yo, id);
      if (!puedeQuitarArchivo(i))
        throw new ConflictException('Landu ya tiene este archivo. Si hay que quitarlo, escríbenos.');
      const { rowCount } = await c.query(
        `DELETE FROM idea_archivos WHERE id = $1 AND idea_id = $2 AND ($3 OR autor_id = $4)`,
        [archivoId, id, yo.papel === 'responsable', yo.personaId],
      );
      if (!rowCount) throw new NotFoundException();
      await this.archivos.porBorrar(c, archivoId);
    });
    await this.archivos.borrar(archivoId);
    return this.una(yo, id);
  }

  async abrirArchivo(yo: Yo, archivoId: string): Promise<Abierto> {
    this.soloCliente(yo);
    const a = await this.archivos.dondeEsta(archivoId);
    if (!a) throw new NotFoundException();
    await this.suya(this.db.pool, yo, a.ideaId);
    return this.archivos.abrir(a);
  }

  private async viva(c: Pick<Conexion, 'query'>, yo: Yo, id: string): Promise<Idea> {
    const i = await this.suya(c, yo, id);
    if (!admiteMaterial(i)) throw new ConflictException('Esta idea ya está cerrada.');
    return i;
  }

  private soloCliente(yo: Yo): void {
    if (yo.parte !== 'cliente') throw new NotFoundException();
  }

  /** Que exista una idea de otra empresa o de un compañero no se dice. */
  private async suya(c: Pick<Conexion, 'query'>, yo: Yo, id: string): Promise<Idea> {
    const [i] = await this.leer(c, 'i.empresa_id = $1 AND i.id = $2', [yo.empresaId, id]);
    if (!i || !puedeVerIdea(i, quien(yo))) throw new NotFoundException();
    return i;
  }

  private async leer(c: Pick<Conexion, 'query'>, filtro: string, valores: unknown[]): Promise<Idea[]> {
    const { rows } = await c.query<Fila>(
      `SELECT i.*, r.id AS reto_id, r.estado AS reto_estado,
         r.id IS NULL AND n.archivado_at IS NOT NULL AS archivada
       FROM ideas i LEFT JOIN retos r ON r.entrante_id = i.entrante_id
         LEFT JOIN retos_entrantes n ON n.id = i.entrante_id
       WHERE ${filtro} ORDER BY i.estado IN ('recibida', 'aceptada') DESC, i.creada_at DESC, i.id LIMIT 500`,
      valores,
    );
    const ids = rows.map((r) => r.id);
    const mensajes = ids.length
      ? await c.query<{
          id: string;
          idea_id: string;
          autor_id: string | null;
          persona: string;
          texto: string;
          at: Date;
        }>(
          'SELECT id, idea_id, autor_id, persona, texto, at FROM idea_mensajes WHERE idea_id = ANY($1) ORDER BY orden',
          [ids],
        )
      : { rows: [] };
    const charla = agrupar(mensajes.rows, (m) => m.idea_id);
    const archivos = await this.archivos.deIdeas(c, ids);
    return rows.map((r) =>
      deFila(
        r,
        charla(r.id).map((m) => ({
          id: m.id,
          autorId: m.autor_id,
          persona: m.persona,
          texto: m.texto,
          at: m.at.toISOString(),
        })),
        archivos(r.id),
      ),
    );
  }

  private async enTransaccion<T>(hacer: (c: Conexion) => Promise<T>): Promise<T> {
    try {
      const r = await transaccion(this.db, hacer);
      this.avisos.empezar();
      void this.entrantes.avisarPendientes();
      return r;
    } catch (e) {
      if (e instanceof ReglaError) throw new ConflictException(e.message);
      throw e;
    }
  }
}
