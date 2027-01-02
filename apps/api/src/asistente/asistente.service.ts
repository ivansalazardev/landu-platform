import { Readable } from 'node:stream';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ARCHIVOS,
  extension,
  faltaEnLectura,
  MAXIMO_PREGUNTA,
  TOPE_AUDIO,
  type InicioZona,
  type PeticionAsistente,
  type RespuestaAsistente,
  type RetoAbierto,
  type TextoLeido,
  type Yo,
} from '@landu/contracts';
import { crearTapador, MAX_REPREGUNTAS, SIN_NOMBRE, SIN_PERFIL, type Idea, type Tapador } from '@landu/core';
import type { DbConnection } from '@landu/db';
import { LicitacionesService } from '../licitaciones/licitaciones.service';
import { DB } from '../retos/retos.service';
import { Antivirus } from '../zona/antivirus';
import { IdeasService } from '../zona/ideas.service';
import { RetosZonaService } from '../zona/retos-zona.service';
import { ZonaService } from '../zona/zona.service';
import { conSitio, enMemoria, leerDocumento } from './documento';
import { caja, enTextos, euros, herramientasDe } from './herramientas';
import { ENTREVISTA, instruccionesPara } from './instrucciones';
import type { Bloque, Modelo, Turno } from './modelo';
import { VOZ, type Transcribir } from './voz';

export const MODELO = Symbol('MODELO');
export const TOPE_DIARIO = Symbol('TOPE_DIARIO');
/** A quien se ha registrado solo: le da para contar su reto, y abrir muchas cuentas no sale a cuenta. */
const TOPE_EN_REVISION = 15;
const VUELTAS = 6;
/** Los balanceadores suelen cortar una petición al minuto. */
const PLAZO_MS = 55_000;

const dia = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'full' });

/**
 * El asistente de la zona. Lee lo mismo que ve la persona, con sus permisos, y nunca cambia nada: lo que prepara lo
 * envía ella por las rutas de siempre. Ni guarda ni registra lo que se escribe.
 */
/** Un documento es pequeño. Si el antivirus se atasca, no puede dejar ocupado el sitio de los demás. */
const REVISAR_MS = 45_000;

@Injectable()
export class AsistenteService {
  private readonly log = new Logger('Asistente');

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(MODELO) private readonly modelo: Modelo | null,
    @Inject(VOZ) private readonly transcribir: Transcribir | null,
    @Inject(TOPE_DIARIO) private readonly tope: number,
    @Inject(ZonaService) private readonly zona: ZonaService,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(IdeasService) private readonly ideas: IdeasService,
    @Inject(LicitacionesService) private readonly licitaciones: LicitacionesService,
    @Inject(Antivirus) private readonly antivirus: Antivirus,
  ) {}

  /** Cuenta como una pregunta: también cuesta dinero. */
  escuchar(yo: Yo, nombre: string, contenido: Readable): Promise<TextoLeido> {
    return conSitio(yo.empresaId, () => this.oir(yo, nombre, contenido));
  }
  private async oir(yo: Yo, nombre: string, contenido: Readable): Promise<TextoLeido> {
    if (yo.parte !== 'cliente') throw new NotFoundException();
    if (!this.transcribir || !this.modelo) throw new ServiceUnavailableException();
    const raro = faltaEnLectura(nombre, 1, 'audio');
    if (raro) throw new BadRequestException(raro);
    const audio = await enMemoria(contenido, TOPE_AUDIO);
    if (!audio.length) throw new BadRequestException(faltaEnLectura(nombre, 0, 'audio'));
    await this.contar(yo);
    let texto: string;
    try {
      texto = await this.transcribir(audio, AbortSignal.timeout(PLAZO_MS));
    } catch (e) {
      const { name, $metadata } = e as Error & { $metadata?: { httpStatusCode?: number } };
      this.log.error(`No se ha podido transcribir: ${name}`);
      if ($metadata?.httpStatusCode === 400 && name === 'BadRequestException')
        throw new UnprocessableEntityException('No hemos podido escuchar ese audio. Prueba a grabarlo otra vez.');
      if (name === 'LimitExceededException')
        throw new ConflictException(
          'Es demasiado largo o hay muchos audios a la vez. Tiene que durar menos de una hora.',
        );
      throw new ServiceUnavailableException();
    }
    if (!texto) throw new UnprocessableEntityException('No se oye a nadie en ese audio. Prueba a grabarlo otra vez.');
    // Lo que añade la petición cabe siempre.
    const tope = MAXIMO_PREGUNTA - 200;
    return { texto: texto.slice(0, tope), cortado: texto.length > tope };
  }

  async leer(yo: Yo, nombre: string, contenido: Readable): Promise<TextoLeido> {
    if (yo.parte !== 'cliente') throw new NotFoundException();
    if (!this.modelo) throw new ServiceUnavailableException();
    const raro = faltaEnLectura(nombre, 1, 'documento');
    if (raro) throw new BadRequestException(raro);
    return conSitio(yo.empresaId, async () => {
      const bytes = await enMemoria(contenido, ARCHIVOS[extension(nombre)]!.tope);
      if (bytes.length) await this.antivirus.revisar(() => Readable.from([bytes]), REVISAR_MS);
      return leerDocumento(nombre, bytes);
    });
  }

  async contestar(yo: Yo, { pantalla, mensajes, documentos = [] }: PeticionAsistente): Promise<RespuestaAsistente> {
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
        documento: async (id) => {
          const a = await this.ideas.abrirArchivo(yo, id);
          const raro = faltaEnLectura(a.nombre, a.bytes, 'documento');
          if (raro) return null;
          return conSitio(yo.empresaId, async () => {
            const leido = a.leer(0, a.bytes - 1).then((contenido) => enMemoria(contenido, a.bytes));
            const bytes = await leido.catch(() => {
              this.log.error(`No se ha podido leer el archivo ${id}`);
              throw new ConflictException('Ese archivo no se puede abrir ahora.');
            });
            // Con los que se dejan leer en una pregunta, queda tiempo para contestar.
            return leerDocumento(a.nombre, bytes, 8);
          });
        },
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
        ...(documentos.length && yo.parte === 'cliente'
          ? [
              {
                type: 'text' as const,
                text: `<archivos>\n${JSON.stringify(enTextos(documentos, tapador.tapar))}\n</archivos>`,
              },
            ]
          : []),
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
   * Lee la prueba de quien se presenta a un reto y le pregunta por lo que ha contestado. No puntúa, no compara y no
   * descarta: eso lo hacen personas. Se le pregunta una vez. Si la IA no contesta, sigue sin repreguntas.
   */
  async repreguntar(yo: Yo, id: string, respuestas: string[]): Promise<RetoAbierto> {
    const z = await this.retos.uno(yo, id);
    const { titulo, descripcion, persona, candidaturas } = z.reto;
    if (!persona || !z.puedeProponer) throw new ConflictException('Este reto ya no admite propuestas.');
    if (respuestas.length !== persona.preguntas.length || respuestas.some((r) => !r))
      throw new ConflictException('Falta contestar alguna pregunta de la prueba.');
    if (!yo.perfil) throw new ConflictException(SIN_PERFIL);
    if (!this.modelo || candidaturas[0]?.repreguntas) return z;
    let preguntas: string[];
    try {
      await this.contar(yo);
      const tapador = crearTapador();
      await this.taparNombres(yo, [], tapador);
      const { habilidades, caso } = persona;
      const prueba = persona.preguntas.map((pregunta, i) => ({ pregunta, respuesta: respuestas[i] }));
      const r = await this.preguntar(yo, {
        instrucciones: ENTREVISTA,
        herramientas: [],
        turnos: [
          {
            role: 'user',
            content: JSON.stringify(
              enTextos({ reto: { titulo, descripcion }, habilidades, caso, prueba }, tapador.tapar),
            ),
          },
        ],
        soloContestar: true,
        hasta: AbortSignal.timeout(PLAZO_MS),
      });
      preguntas = r.stop_reason === 'end_turn' ? enPreguntas(r.content) : [];
    } catch (e) {
      if (e instanceof HttpException) return z;
      throw e;
    }
    return preguntas.length ? this.retos.actuar(yo, id, { tipo: 'repreguntar', preguntas }) : z;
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
  private async contar({ empresaId, papel, enRevision }: Yo): Promise<void> {
    const cuenta = papel === 'equipo' ? 'preguntas_equipo' : 'preguntas';
    const { rowCount } = await this.db.pool.query(
      `INSERT INTO asistente_usos AS u (empresa_id, dia, ${cuenta})
       VALUES ($1, (now() AT TIME ZONE 'Europe/Madrid')::date, 1)
       ON CONFLICT (empresa_id, dia) DO UPDATE SET ${cuenta} = u.${cuenta} + 1 WHERE u.${cuenta} < $2`,
      [empresaId, enRevision ? Math.min(this.tope, TOPE_EN_REVISION) : this.tope],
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

/**
 * Una por línea. Lo que no sea una pregunta corta no se enseña, y tampoco lo que nombre a alguien: la leerá el cliente
 * antes de saber quién se presenta.
 */
const enPreguntas = (bloques: Bloque[]): string[] =>
  bloques
    .flatMap((b) => (b.type === 'text' ? b.text.split('\n') : []))
    .map((l) => l.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter((l) => l.endsWith('?') && l.length > 10 && l.length <= 300 && !/\[\[\d+\]\]/.test(l))
    .slice(0, MAX_REPREGUNTAS);

async function enOrden<A, B>(lista: A[], hacer: (a: A) => Promise<B>): Promise<B[]> {
  const hechos: B[] = [];
  for (const x of lista) hechos.push(await hacer(x));
  return hechos;
}
