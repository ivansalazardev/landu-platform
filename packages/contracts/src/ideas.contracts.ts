import type { AccionIdea, Idea, Papel } from '@landu/core';
import { z } from 'zod';
import { BusquedaSchema } from './busqueda.contracts.js';

const id = z.string().uuid();
export const TOPES_IDEA = { titulo: 160, descripcion: 2000, alcance: 4000, nota: 1000 } as const;
export const TextoIdeaSchema = z.object({
  titulo: z.string().trim().min(3, 'Ponle un título.').max(TOPES_IDEA.titulo),
  descripcion: z
    .string()
    .trim()
    .min(20, 'Cuéntalo en una o dos frases para que se pueda entender.')
    .max(TOPES_IDEA.descripcion, 'Resúmelo en menos de 2.000 caracteres.'),
  alcance: z.string().trim().max(TOPES_IDEA.alcance, 'Resúmelo en menos de 4.000 caracteres.'),
});

export const NuevaIdeaSchema = TextoIdeaSchema.extend({
  /** Lo crea el navegador; repetir un envío con el mismo id no la duplica. */
  envioId: id,
  origen: z.enum(['zona', 'asistente']),
  /** Un responsable puede darla por aceptada en el mismo paso y pasar a decidir cómo se resuelve. */
  aceptar: z.boolean(),
});
export type NuevaIdea = z.infer<typeof NuevaIdeaSchema>;

const nota = z.string().trim().max(TOPES_IDEA.nota);
export const AccionIdeaSchema = z.discriminatedUnion('tipo', [
  TextoIdeaSchema.extend({ tipo: z.literal('mejorar') }),
  z.object({ tipo: z.literal('aceptar') }),
  z.object({ tipo: z.literal('buscar'), busqueda: BusquedaSchema }),
  z.object({ tipo: z.literal('interna'), nota }),
  z.object({ tipo: z.literal('resolver'), nota }),
  z.object({ tipo: z.literal('descartar'), motivo: nota.min(1, 'Cuenta por qué: lo lee quien la propuso.') }),
  z.object({ tipo: z.literal('reabrir') }),
  z.object({ tipo: z.literal('retirar') }),
]) satisfies z.ZodType<AccionIdea, z.ZodTypeDef, unknown>;
/** La versión que la persona tenía delante al decidir. */
export const PeticionIdeaSchema = z.object({ version: z.number().int().nonnegative(), accion: AccionIdeaSchema });
export type PeticionIdea = z.infer<typeof PeticionIdeaSchema>;

/** Una pregunta o una respuesta. No cambia la versión: conversar no pisa lo que otro esté decidiendo. */
export const MensajeIdeaSchema = z.object({
  texto: z.string().trim().min(1, 'Escribe algo antes de enviarlo.').max(2000),
});

export interface IdeasZona {
  ideas: Idea[];
}

// ---------- Personas de la empresa ----------

const Correo = z.string().trim().toLowerCase().email('Revisa el correo: le falta algo.').max(200);
const papel = z.enum(['responsable', 'equipo']);
export const NuevaPersonaSchema = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre de la persona.').max(120),
  correo: Correo,
  papel,
});
export type NuevaPersona = z.infer<typeof NuevaPersonaSchema>;
/** Sin papel, deja de tener acceso. */
export const CambiarPersonaSchema = z.object({ papel: papel.nullable() });
export const DominioSchema = z.object({ activo: z.boolean() });

export interface PersonaZona {
  id: string;
  nombre: string;
  correo: string;
  papel: Papel;
  /** Invitada, pero todavía no ha entrado. */
  pendiente: boolean;
  /** Quien está mirando: no se puede quitar a sí misma. */
  tu: boolean;
}
export interface PersonasZona {
  personas: PersonaZona[];
  /** El dominio con el que cualquiera puede entrar a proponer, si está activado. */
  dominio: string | null;
  /** El que podría activar quien mira: el de su propio correo, si es de empresa. */
  dominioPosible: string | null;
  hayCorreo: boolean;
}

// ---------- Conexión con Claude y ChatGPT ----------

const secreto = z.string().regex(/^[\w-]{43}$/);
export const SolicitudConexionSchema = z.object({ solicitud: secreto });
export const DecidirConexionSchema = z.object({ solicitud: secreto, acepta: z.boolean() });
export interface SolicitudConexion {
  /** Cómo dice llamarse. La dirección a la que se vuelve es la que no engaña. */
  nombre: string;
  vuelveA: string;
  persona: string;
  empresa: string;
}
export interface ConexionZona {
  id: string;
  nombre: string;
  desde: string;
  usadaAt: string | null;
}
