import type { TextoIdea, TipoIncidencia } from '@landu/core';
import { z } from 'zod';
import { ARCHIVOS, extension } from './busqueda.contracts.js';

/** Diez minutos hablando son unos 9.000 caracteres. */
export const MAXIMO_PREGUNTA = 10_000;
/** De cada documento se lee, como mucho, el principio. */
export const MAXIMO_DOCUMENTO = 15_000;
export const DOCUMENTOS_A_LA_VEZ = 4;
/** De estos se saca el texto. Los demás se adjuntan y la IA no los ve. */
export const SE_LEEN: readonly string[] = ['pdf', 'docx', 'xlsx', 'pptx', 'odt', 'ods', 'txt', 'csv'];
/** Lo que graba un navegador y lo que mandan los móviles. `opus` es lo que comparte WhatsApp. */
export const AUDIOS: readonly string[] = ['webm', 'mp4', 'm4a', 'mp3', 'wav', 'ogg', 'opus', 'amr', 'flac'];
const MB = 1024 * 1024;
export const TOPE_AUDIO = 15 * MB;
export const MINUTOS_GRABANDO = 10;
/** Por qué no se puede escuchar o leer. Vacío si se puede. */
export function faltaEnLectura(nombre: string, bytes: number, de: 'audio' | 'documento'): string {
  if (!(de === 'audio' ? AUDIOS : SE_LEEN).includes(extension(nombre)))
    return 'Ese tipo de archivo no lo podemos leer.';
  if (!bytes) return 'El archivo está vacío.';
  const tope = de === 'audio' ? TOPE_AUDIO : ARCHIVOS[extension(nombre)]!.tope;
  return bytes > tope ? `Pesa demasiado: el máximo son ${tope / MB} MB.` : '';
}
/** Lo que se ha sacado de un audio o de un documento. */
export interface TextoLeido {
  texto: string;
  /** Era más largo: solo está el principio. */
  cortado: boolean;
}
/** Lo que cabe de la conversación en una petición. El navegador manda lo último que quepa. */
export const MAXIMO_CHARLA = 24_000;

/** La conversación vive en el navegador: el servicio no la guarda. */
export const PeticionAsistenteSchema = z.object({
  /** La pantalla que tiene delante, para entender «esto» o «este reto». */
  pantalla: z.string().max(120),
  mensajes: z
    .array(z.object({ de: z.enum(['yo', 'asistente']), texto: z.string().trim().min(1).max(MAXIMO_CHARLA) }))
    .min(1)
    .max(40)
    .refine((l) => l.at(-1)?.de === 'yo', 'Escribe algo antes de enviarlo.')
    .refine((l) => (l.at(-1)?.texto.length ?? 0) <= MAXIMO_PREGUNTA, 'Escríbelo en menos de 10.000 caracteres.')
    .refine((l) => l.reduce((s, m) => s + m.texto.length, 0) <= MAXIMO_CHARLA, 'La conversación es demasiado larga.'),
  /** El texto de lo que ha adjuntado al contar un reto. Va entero en cada pregunta: el servicio no lo guarda. */
  documentos: z
    .array(z.object({ nombre: z.string().trim().min(1).max(160), texto: z.string().max(MAXIMO_DOCUMENTO) }))
    .max(DOCUMENTOS_A_LA_VEZ)
    .default([]),
});
export type PeticionAsistente = z.input<typeof PeticionAsistenteSchema>;

/** Lo que deja preparado. No hace nada hasta que la persona lo revisa y lo envía ella. */
export type Borrador =
  | {
      tipo: 'propuesta';
      retoId: string;
      titulo: string;
      solucion: string;
      parecido: string;
      condiciones: string;
      /** Sin importes ni fechas: el precio lo pone la persona. */
      entregas: { titulo: string; criterios: string[] }[];
    }
  | { tipo: 'mensaje_reto'; retoId: string; candidaturaId: string | null; titulo: string; para: string; texto: string }
  | { tipo: 'mensaje_proyecto'; proyectoId: string; titulo: string; para: string; texto: string }
  | {
      tipo: 'incidencia';
      proyectoId: string;
      titulo: string;
      entregaId: string | null;
      entrega: string;
      motivo: TipoIncidencia;
      urgente: boolean;
      texto: string;
    }
  | ({
      tipo: 'reto';
      /** La idea que mejora, si no es nueva, y la versión que leyó. */
      idea: { id: string; version: number } | null;
      /** Lo que falta por saber, para completarlo si se quiere. */
      preguntas: string[];
    } & TextoIdea);

export interface RespuestaAsistente {
  /** Párrafos, listas con guion, **negrita** y enlaces a pantallas de la zona. */
  texto: string;
  borradores: Borrador[];
}
