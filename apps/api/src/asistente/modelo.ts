import Anthropic from '@anthropic-ai/sdk';
import type { Beta } from '@anthropic-ai/sdk/resources/beta/beta';
import type { RetosConfig } from '../retos/config';

export type Mensaje = Beta.Messages.BetaMessage;
export type Turno = Beta.Messages.BetaMessageParam;
export type Herramienta = Beta.Messages.BetaTool;
export type Bloque = Beta.Messages.BetaContentBlock;

export interface Pregunta {
  instrucciones: string;
  herramientas: Herramienta[];
  turnos: Turno[];
  /** En la última vuelta ya no puede pedir más datos: tiene que contestar. */
  soloContestar: boolean;
  hasta: AbortSignal;
}
export type Modelo = (p: Pregunta) => Promise<Mensaje>;

/** Sin clave no hay asistente, y la zona no lo enseña. */
export function crearModelo(config: Pick<RetosConfig, 'ANTHROPIC_API_KEY' | 'ASISTENTE_URL'>): Modelo | null {
  if (!config.ANTHROPIC_API_KEY) return null;
  const cliente = new Anthropic({
    apiKey: config.ANTHROPIC_API_KEY,
    baseURL: config.ASISTENTE_URL,
    maxRetries: 1,
    // El registro de la librería puede llevar el contenido de las peticiones.
    logLevel: 'off',
  });
  return ({ instrucciones, herramientas, turnos, soloContestar, hasta }) =>
    cliente.beta.messages.create(
      {
        model: 'claude-opus-5-6',
        max_tokens: 8000,
        output_config: { effort: 'low' },
        // Si un filtro de seguridad rechaza la pregunta por error, contesta otro modelo en la misma llamada.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        // Las instrucciones y las herramientas son iguales para todos: se leen de la caché, mucho más barata.
        system: [{ type: 'text', text: instrucciones, cache_control: { type: 'ephemeral' } }],
        ...(herramientas.length
          ? { tools: herramientas, tool_choice: { type: soloContestar ? ('none' as const) : ('auto' as const) } }
          : {}),
        messages: turnos,
      },
      { signal: hasta },
    );
}
