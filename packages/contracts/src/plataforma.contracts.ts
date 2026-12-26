import {
  TIPOS_INCIDENCIA,
  type Accion,
  type AccionLandu,
  type Pago,
  type Parte,
  type Proyecto,
  type Relacion,
  type Reputacion,
  type ReputacionPublica,
  type ResumenProyecto,
  type Tarea,
} from '@landu/core';
import { z } from 'zod';

const texto = (max: number) => z.string().trim().min(1, 'Escribe algo antes de enviarlo.').max(max);
const id = z.string().uuid();
const incidenciaId = id;
const entregaId = id;
const mensaje = z.object({ tipo: z.literal('mensaje'), texto: texto(4000) });

export const AccionSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('aceptar_acuerdo') }),
  z.object({ tipo: z.literal('enviar'), entregaId, evidencias: z.array(z.string().trim().max(2000)).max(20) }),
  z.object({ tipo: z.literal('aprobar'), entregaId }),
  z.object({ tipo: z.literal('pedir_cambios'), entregaId, motivo: texto(2000) }),
  z.object({
    tipo: z.literal('abrir'),
    motivo: z.enum(TIPOS_INCIDENCIA),
    entregaId: entregaId.nullable(),
    urgente: z.boolean(),
    texto: texto(4000),
  }),
  z.object({ tipo: z.literal('responder'), incidenciaId, texto: texto(4000) }),
  z.object({ tipo: z.literal('resolver'), incidenciaId }),
  z.object({ tipo: z.literal('mediar'), incidenciaId, texto: texto(4000) }),
  z.object({ tipo: z.literal('contestar_medida'), incidenciaId, acepta: z.boolean() }),
  mensaje,
  z.object({
    tipo: z.literal('valorar'),
    puntos: z.record(z.string().max(20), z.number().int().min(1).max(5)),
    repetiria: z.boolean(),
    comentario: z.string().trim().max(1000),
  }),
]) satisfies z.ZodType<Accion, z.ZodTypeDef, unknown>;

export const AccionLanduSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('proponer'), incidenciaId, medida: texto(1000) }),
  z.object({
    tipo: z.literal('cerrar_sin_acuerdo'),
    incidenciaId,
    motivo: texto(2000),
    responsable: z.enum(['cliente', 'proveedor']).nullable(),
  }),
  mensaje,
]) satisfies z.ZodType<AccionLandu, z.ZodTypeDef, unknown>;

/** La versión del proyecto que la persona tenía delante al decidir. */
const version = z.number().int().nonnegative();
export const PeticionAccionSchema = z.object({ version, accion: AccionSchema });
export const PeticionLanduSchema = z.object({ version, accion: AccionLanduSchema });

export const EntrarZonaSchema = z.object({ enlace: z.string().regex(/^[\w-]{43}$/) });
export const ConfianzaSchema = z.object({ confianza: z.boolean() });

export const AltaEmpresaSchema = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre de la empresa.').max(160),
  parte: z.enum(['cliente', 'proveedor']),
});
export type AltaEmpresa = z.infer<typeof AltaEmpresaSchema>;
export const AltaAccesoSchema = z.object({
  persona: z.string().trim().min(2, 'Escribe el nombre de la persona.').max(120),
});

const Fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
  }, 'Esa fecha no existe.');
export const AltaProyectoSchema = z.object({
  titulo: z.string().trim().min(3, 'Ponle un título.').max(160),
  resumen: z.string().trim().max(2000),
  condiciones: z.string().trim().max(4000),
  clienteId: id,
  proveedorId: id,
  entregas: z
    .array(
      z.object({
        titulo: z.string().trim().min(2, 'Ponle nombre a la entrega.').max(160),
        importeCent: z.number().int().nonnegative().max(1_000_000_000),
        vence: Fecha,
        criterios: z.array(z.string().trim().min(2).max(300)).min(1, 'Hace falta al menos una condición.').max(20),
      }),
    )
    .min(1, 'Hace falta al menos una entrega.')
    .max(20)
    .refine((l) => l.every((e, i) => !i || l[i - 1]!.vence <= e.vence), 'Las entregas van por orden de fecha.'),
});
export type AltaProyecto = z.infer<typeof AltaProyectoSchema>;

export interface Yo {
  empresaId: string;
  empresa: string;
  parte: Parte;
  persona: string;
}
export interface InicioZona {
  yo: Yo;
  tareas: Tarea[];
  proyectos: ResumenProyecto[];
  reputacion: Reputacion;
}
export interface ProyectoZona {
  proyecto: Proyecto;
  tareas: Tarea[];
  /** Lo que se ve de la otra parte. */
  otra: ReputacionPublica;
  /** Se dice que ya ha valorado, pero no qué ha puesto. */
  otraHaValorado: boolean;
  cierreValoraciones: string | null;
  valoracionesVisibles: boolean;
}
export type RelacionZona = Relacion & { reputacion: ReputacionPublica };
export interface ZonaDatos {
  inicio: InicioZona;
  pagos: Pago[];
  relaciones: RelacionZona[];
}

export interface EmpresaPanel {
  id: string;
  nombre: string;
  parte: Parte;
  /** Personas que ya han entrado alguna vez. */
  personas: string[];
  reputacion: ReputacionPublica;
}
export interface PlataformaPanel {
  empresas: EmpresaPanel[];
  proyectos: (ResumenProyecto & { cliente: string })[];
  /** Proyectos con una incidencia en mediación, también mientras se contesta a la salida propuesta. */
  mediaciones: Proyecto[];
}
