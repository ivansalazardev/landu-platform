import { ConflictException, Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { InicioZona, PeticionAsistente, RespuestaAsistente, Yo } from '@landu/contracts';
import { crearTapador, SIN_NOMBRE, type Idea, type Tapador } from '@landu/core';
import type { DbConnection } from '@landu/db';
import { LicitacionesService } from '../licitaciones/licitaciones.service';
import { DB } from '../retos/retos.service';
import { IdeasService } from '../zona/ideas.service';
import { RetosZonaService } from '../zona/retos-zona.service';
import { ZonaService } from '../zona/zona.service';
import { caja, enTextos, euros, herramientasDe } from './herramientas';
import { instruccionesPara } from './instrucciones';
import type { Bloque, Modelo, Turno } from './modelo';

export const MODELO = Symbol('MODELO');
export const TOPE_DIARIO = Symbol('TOPE_DIARIO');
const VUELTAS = 6;
/** Los balanceadores suelen cortar una petición al minuto. */
const PLAZO_MS = 55_000;

const dia = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'full' });

/**
 * El asistente de la zona. Lee lo mismo que ve la persona, con sus permisos, y nunca cambia nada: lo que prepara lo
 * envía ella por las rutas de siempre. Ni guarda ni registra lo que se escribe.
 */
@Injectable()
export class AsistenteService {
  private readonly log = new Logger('Asistente');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(MODELO) private readonly modelo: Modelo | null,
    @Inject(TOPE_DIARIO) private readonly tope: number,
    @Inject(ZonaService) private readonly zona: ZonaService,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(IdeasService) private readonly ideas: IdeasService,
    @Inject(LicitacionesService) private readonly licitaciones: LicitacionesService,
  ) {}

  async contestar(yo: Yo, { pantalla, mensajes }: PeticionAsistente): Promise<RespuestaAsistente> {
    if (!this.modelo) throw new ServiceUnavailableException();
    await this.contar(yo);

    const inicio = await this.zona.inicio(yo);
    const ideas = yo.parte === 'cliente' ? await this.ideas.lista(yo) : [];
    const tapador = crearTapador();
    await this.taparNombres(yo, ideas, tapador);
    const herramientas = caja(
      yo,
      {
        reto: (id) => this.retos.uno(yo, id),
        proyecto: (id) => this.zona.proyecto(yo, id),
        pagos: () => this.zona.pagos(yo),
        idea: (id) => this.ideas.una(yo, id),
        licitaciones: async () => (await this.licitaciones.lista()).abiertas,
      },
      tapador,
    );

    const turnos = mensajes.map((m): Turno => ({
      role: m.de === 'yo' ? 'user' : 'assistant',
      content: tapador.tapar(m.texto),
    }));
    const pregunta = turnos.pop()!;
    turnos.push({
      role: 'user',
      content: [
        { type: 'text', text: `<contexto>\n${contexto(inicio, ideas, pantalla, tapador)}\n</contexto>` },
        { type: 'text', text: pregunta.content as string },
      ],
    });

    const hasta = AbortSignal.timeout(PLAZO_MS);
    for (let vuelta = 1; vuelta <= VUELTAS; vuelta++) {
      const r = await this.preguntar(yo, {
        instrucciones: instruccionesPara(yo),
        herramientas: herramientasDe(yo),
        turnos,
        soloContestar: vuelta === VUELTAS,
        hasta,
      });
      if (r.stop_reason === 'refusal')
        return {
          texto: 'Con eso no te puedo ayudar. Si es sobre tu trabajo con Landu, prueba a contármelo de otra manera.',
          borradores: [],
        };
      if (r.stop_reason === 'tool_use') {
        const sigue = paraSeguir(r.content);
        turnos.push({ role: 'assistant', content: sigue });
        const usos = sigue.flatMap((b) => (b.type === 'tool_use' ? b : []));
        turnos.push({
          role: 'user',
          // Una detrás de otra: el orden de los borradores es el que ha pedido el modelo.
          content: await enOrden(usos, async (u) => {
            const { texto, mal } = await herramientas.usar(u.name, u.input);
            return { type: 'tool_result' as const, tool_use_id: u.id, content: texto, is_error: mal };
          }),
        });
        continue;
      }
      const texto = r.content
        .flatMap((b) => (b.type === 'text' ? b.text : []))
        .join('')
        .trim();
      if (!texto || (r.stop_reason !== 'end_turn' && r.stop_reason !== 'max_tokens')) break;
      return {
        texto: tapador.destapar(r.stop_reason === 'max_tokens' ? `${texto}…` : texto),
        borradores: herramientas.borradores,
      };
    }
    this.log.error('El asistente no ha llegado a contestar.');
    throw new ServiceUnavailableException();
  }

  /**
   * Todos los nombres se saben antes de mandar nada: la conversación que vuelve del navegador ya los lleva escritos. De
   * cada empresa, también las personas dadas de alta, aunque todavía no hayan hecho nada.
   */
  private async taparNombres(yo: Yo, ideas: Idea[], tapador: Tapador): Promise<void> {
    // Quien solo propone ideas no sabe con quién trabaja su empresa. No se le leen: que un nombre volviera completado ya
    // le diría que hay relación.
    const nadie = { empresas: [], personas: [] };
    const manda = yo.papel === 'responsable';
    const suyas = manda ? await this.zona.implicadas(yo) : nadie;
    const detras = manda ? await this.retos.implicadas(yo) : nadie;
    const visibles = new Set([yo.empresaId, ...suyas.empresas.map((e) => e.id)]);
    const { rows } = await this.db.pool.query<{ empresa_id: string; nombre: string }>(
      'SELECT empresa_id, nombre FROM personas WHERE empresa_id = ANY($1) AND nombre <> $2',
      [[...visibles, ...detras.empresas.map((e) => e.id)], SIN_NOMBRE],
    );
    const deAlta = (visible: boolean) =>
      rows.filter((p) => visibles.has(p.empresa_id) === visible).map((p) => p.nombre);
    tapador.empresas([yo.empresa, ...suyas.empresas.map((e) => e.nombre)]);
    tapador.personas(
      [
        yo.persona,
        ...suyas.personas,
        ...deAlta(true),
        ...ideas.flatMap((i) => [i.autor.nombre, ...[...i.pasos, ...i.mensajes, ...i.archivos].map((p) => p.persona)]),
      ].filter((n) => n !== SIN_NOMBRE),
    );
    tapador.ocultos(
      detras.empresas.map((e) => e.nombre),
      [...detras.personas, ...deAlta(false)],
    );
  }

  private async preguntar(yo: Yo, p: Parameters<Modelo>[0]) {
    try {
      const r = await this.modelo!(p);
      const { input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens } = r.usage;
      await this.db.pool.query(
        `UPDATE asistente_usos SET entrada = entrada + $2, de_cache = de_cache + $3, salida = salida + $4
         WHERE empresa_id = $1 AND dia = (now() AT TIME ZONE 'Europe/Madrid')::date`,
        [yo.empresaId, input_tokens + (cache_creation_input_tokens ?? 0), cache_read_input_tokens ?? 0, output_tokens],
      );
      return r;
    } catch (e) {
      // Solo la clase de fallo: el mensaje podría llevar lo que se ha escrito.
      this.log.error(`El modelo no contesta: ${(e as { status?: number }).status ?? (e as Error).name}`);
      throw new ServiceUnavailableException();
    }
  }

  /** Cuenta la pregunta y comprueba el tope en una sola orden: dos a la vez no se lo saltan. */
  private async contar({ empresaId, papel }: Yo): Promise<void> {
    const cuenta = papel === 'equipo' ? 'preguntas_equipo' : 'preguntas';
    const { rowCount } = await this.db.pool.query(
      `INSERT INTO asistente_usos AS u (empresa_id, dia, ${cuenta})
       VALUES ($1, (now() AT TIME ZONE 'Europe/Madrid')::date, 1)
       ON CONFLICT (empresa_id, dia) DO UPDATE SET ${cuenta} = u.${cuenta} + 1 WHERE u.${cuenta} < $2`,
      [empresaId, this.tope],
    );
    if (!rowCount)
      throw new ConflictException(
        papel === 'equipo'
          ? 'Por hoy tu empresa ha llegado al máximo de preguntas. Mañana puedes seguir, o escribe tu idea a mano.'
          : 'Por hoy tu empresa ha llegado al máximo de preguntas. Mañana puedes seguir.',
      );
  }
}

/** Lo que tiene la persona delante, para no gastar una vuelta en preguntarlo. */
function contexto(d: InicioZona, ideas: Idea[], pantalla: string, tapador: Tapador): string {
  const datos = {
    hoy: dia.format(new Date()),
    pantalla: pantalla || 'inicio',
    persona: d.yo.persona,
    empresa: d.yo.empresa,
    pendiente: [
      ...d.tareas.map((t) => ({
        que: t.que,
        proyecto: t.proyecto,
        proyectoId: t.proyectoId,
        antesDe: t.antesDe,
        vencida: t.vencida,
      })),
      ...d.tareasRetos.map((t) => ({ que: t.que, reto: t.reto, retoId: t.retoId, antesDe: t.antesDe })),
    ],
    proyectos: d.proyectos.map(({ aprobadoCent, totalCent, ...p }) => ({
      ...p,
      aprobado: euros(aprobadoCent),
      total: euros(totalCent),
    })),
    retos: d.retos,
    ideas: ideas
      .slice(0, 30)
      .map((i) => ({ id: i.id, titulo: i.titulo, estado: i.estado, propuestaPor: i.autor.nombre, desde: i.at })),
    reputacion: {
      nota: d.reputacion.nota,
      valoraciones: d.reputacion.valoraciones,
      topLandu: d.reputacion.top,
      loQueFaltaParaTopLandu: d.reputacion.camino?.requisitos ?? [],
      incidenciasSinCerrar: d.reputacion.sinCerrar.length,
    },
  };
  return JSON.stringify(enTextos(datos, tapador.tapar));
}

/** Si a mitad ha seguido otro modelo, lo que pensó y pidió el primero no se le devuelve. */
function paraSeguir(bloques: Bloque[]): Bloque[] {
  const corte = bloques.map((b) => b.type).lastIndexOf('fallback');
  const interno = ['thinking', 'redacted_thinking', 'tool_use'];
  return bloques.filter((b, i) => i >= corte || !interno.includes(b.type));
}

async function enOrden<A, B>(lista: A[], hacer: (a: A) => Promise<B>): Promise<B[]> {
  const hechos: B[] = [];
  for (const x of lista) hechos.push(await hacer(x));
  return hechos;
}
