import type { TipoIncidencia } from '@landu/core';
import { z } from 'zod';

export const MAXIMO_PREGUNTA = 2000;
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
    .refine((l) => (l.at(-1)?.texto.length ?? 0) <= MAXIMO_PREGUNTA, 'Escríbelo en menos de 2.000 caracteres.')
    .refine((l) => l.reduce((s, m) => s + m.texto.length, 0) <= MAXIMO_CHARLA, 'La conversación es demasiado larga.'),
});
export type PeticionAsistente = z.infer<typeof PeticionAsistenteSchema>;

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
  | { tipo: 'reto'; texto: string };

export interface RespuestaAsistente {
  /** Párrafos, listas con guion, **negrita** y enlaces a pantallas de la zona. */
  texto: string;
  borradores: Borrador[];
}

/** Un reto contado desde la zona, por un cliente que ya ha entrado. */
export const RetoDesdeZonaSchema = z.object({
  /** Lo crea el navegador; repetir un envío con el mismo id no duplica el reto. */
  envioId: z.string().uuid(),
  descripcion: z
    .string()
    .trim()
    .min(20, 'Cuéntalo en una o dos frases para que podamos entenderlo.')
    .max(2000, 'Resúmelo en menos de 2.000 caracteres.'),
});
export type RetoDesdeZona = z.infer<typeof RetoDesdeZonaSchema>;
