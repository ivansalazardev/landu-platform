import type { Yo } from '@landu/contracts';
import { TextoIdeaSchema } from '@landu/contracts';
import type { Idea } from '@landu/core';
import { createMcpHandler, fromJsonSchema, McpServer } from '@modelcontextprotocol/server';
import { memorySkillFiles, SkillsExtension } from '@modelcontextprotocol/server/ext/skills';
import { INSTRUCCIONES, NOMBRE_SKILL, SKILL } from './skill';
import { PERMISO } from './conexion.service';

export interface FuentesMcp {
  proponer(yo: Yo, texto: { titulo: string; descripcion: string; alcance: string }): Promise<Idea>;
  suyas(yo: Yo): Promise<Idea[]>;
  /** El motivo, si se le puede contar a la persona. */
  motivo(e: unknown): string | null;
  apuntarFallo(e: unknown): void;
  web: string;
}

const SITUACION: Record<Idea['estado'], string> = {
  recibida: 'Pendiente de que la revise un responsable',
  aceptada: 'Aceptada: un responsable decide cómo se resuelve',
  enviada: 'Se busca quien la resuelva: Landu prepara la ficha',
  interna: 'La va a resolver la propia empresa',
  resuelta: 'Resuelta por la propia empresa',
  descartada: 'No sigue adelante',
  retirada: 'Retirada por quien la propuso',
};
function situacion(i: Idea): string {
  if (i.reto && i.reto.estado !== 'borrador') return 'Publicada como reto';
  return i.archivada ? 'Landu no la lleva adelante; decide su empresa' : SITUACION[i.estado];
}
const seguridad = [{ type: 'oauth2', scopes: [PERMISO] }];
const contesta = (texto: string, mal = false) => ({ content: [{ type: 'text' as const, text: texto }], isError: mal });

const NO_VA = 'Landu no contesta ahora mismo. Se puede probar otra vez en un momento.';

/** El conector. Cada petición lleva su persona: aquí no se guarda ninguna sesión. */
export function crearConector(f: FuentesMcp) {
  // Se lee una vez: es un texto fijo.
  const guia = SkillsExtension.load(memorySkillFiles({ [`${NOMBRE_SKILL}/SKILL.md`]: SKILL }));
  // El detalle de un fallo se queda en el servicio.
  const fallo = (e: unknown) => {
    const motivo = f.motivo(e);
    if (motivo === null) f.apuntarFallo(e);
    return contesta(motivo ?? NO_VA, true);
  };
  return createMcpHandler(
    async ({ authInfo }) => {
      const yo = authInfo!.extra!.yo as Yo;
      const servidor = new McpServer(
        { name: 'landu', title: 'Landu', version: '1.0.0', websiteUrl: f.web },
        { instructions: INSTRUCCIONES, extensions: [await guia] },
      );
      servidor.registerTool(
        'sugerir_reto',
        {
          title: 'Proponer un reto a mi empresa en Landu',
          description:
            'Guarda en Landu una idea de la persona: un problema de trabajo que se repite y que la tecnología podría resolver. Queda pendiente de que la revise un responsable de su empresa; no se publica. Úsala cuando la persona lo pida o acepte tu ofrecimiento. Escribe tú el texto con lo que ha contado, sin inventar, y sin nombres de personas o empresas, contactos ni datos confidenciales.',
          inputSchema: fromJsonSchema<Record<string, unknown>>({
            type: 'object',
            properties: {
              titulo: {
                type: 'string',
                minLength: 3,
                maxLength: 160,
                description: 'El problema, en menos de diez palabras',
              },
              descripcion: {
                type: 'string',
                minLength: 20,
                maxLength: 2000,
                description: 'Qué pasa hoy, cada cuánto, qué cuesta y qué se espera conseguir. De dos a cinco frases.',
              },
              alcance: {
                type: 'string',
                maxLength: 4000,
                description: 'Herramientas, volúmenes y límites que conviene saber. Vacío si no se sabe.',
              },
            },
            required: ['titulo', 'descripcion'],
            additionalProperties: false,
          }),
          annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
          _meta: { securitySchemes: seguridad },
        },
        async (entrada) => {
          const texto = TextoIdeaSchema.safeParse({ alcance: '', ...entrada });
          if (!texto.success) return contesta(texto.error.issues[0]!.message, true);
          try {
            const i = await f.proponer(yo, texto.data);
            return contesta(
              `Propuesta guardada: «${i.titulo}». ${situacion(i)}. Se puede ver, corregir y añadirle archivos o vídeos en ${f.web}/zona/ideas/${i.id}`,
            );
          } catch (e) {
            return fallo(e);
          }
        },
      );
      servidor.registerTool(
        'mis_retos_sugeridos',
        {
          title: 'Ver qué ha pasado con mis ideas en Landu',
          description: 'Las últimas ideas que ha propuesto esta persona en Landu y en qué ha quedado cada una.',
          inputSchema: fromJsonSchema<Record<string, unknown>>({
            type: 'object',
            properties: {},
            additionalProperties: false,
          }),
          annotations: { readOnlyHint: true, openWorldHint: false },
          _meta: { securitySchemes: seguridad },
        },
        async () => {
          const suyas = await f.suyas(yo).catch((e: unknown) => (f.apuntarFallo(e), null));
          if (!suyas) return contesta(NO_VA, true);
          if (!suyas.length) return contesta('Todavía no ha propuesto ninguna idea.');
          return contesta(
            JSON.stringify(
              suyas.slice(0, 20).map((i) => ({
                titulo: i.titulo,
                situacion: situacion(i),
                // Solo si hay algo escrito: lo que un compañero ha puesto para él no sale de Landu.
                hanDejadoUnaNota: i.estado !== 'recibida' && Boolean(i.pasos.at(-1)?.nota),
                // Qué le preguntan se lee dentro.
                leHanPreguntado:
                  i.estado === 'recibida' && (i.mensajes.at(-1)?.autorId ?? yo.personaId) !== yo.personaId,
                propuesta: i.at,
                enlace: `${f.web}/zona/ideas/${i.id}`,
              })),
            ),
          );
        },
      );
      return servidor;
    },
    { responseMode: 'json', maxSubscriptions: 0, logger: { debug() {}, info() {}, warn() {}, error() {} } as never },
  );
}
