import {
  CUALQUIERA,
  TIPOS_INCIDENCIA,
  type Accion,
  type AccionLandu,
  type AccionReto,
  type AccionRetoLandu,
  type Archivo,
  type Busqueda,
  type Pago,
  type Papel,
  type Parte,
  type PerfilProveedor,
  type PrimerPaso,
  type Proyecto,
  type Relacion,
  type Reputacion,
  type ReputacionPublica,
  type ResumenProyecto,
  type ResumenReto,
  type RetoZona,
  type Tarea,
  type TareaReto,
} from '@landu/core';
import { z } from 'zod';
import {
  CriteriosSchema,
  type DatosEmpresa,
  Fecha,
  PerfilSchema,
  PersonaSchema,
  requisitosSchema,
} from './busqueda.contracts.js';
import type { RetoEntrante } from './retos.contracts.js';

const texto = (max: number) => z.string().trim().min(1, 'Escribe algo antes de enviarlo.').max(max);
const id = z.string().uuid();
const incidenciaId = id;
const entregaId = id;
const mensaje = z.object({ tipo: z.literal('mensaje'), texto: texto(4000) });

const contestarCancelacion = z.object({ tipo: z.literal('contestar_cancelacion'), acepta: z.boolean() });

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
  z.object({ tipo: z.literal('cancelar'), motivo: texto(1000) }),
  contestarCancelacion,
  z.object({
    tipo: z.literal('valorar'),
    puntos: z.record(z.string().max(20), z.number().int().min(1).max(5)),
    repetiria: z.boolean(),
    comentario: z.string().trim().max(1000),
  }),
]) satisfies z.ZodType<Accion>;

export const AccionLanduSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('proponer'), incidenciaId, medida: texto(1000) }),
  z.object({
    tipo: z.literal('cerrar_sin_acuerdo'),
    incidenciaId,
    motivo: texto(2000),
    responsable: z.enum(['cliente', 'proveedor']).nullable(),
  }),
  contestarCancelacion,
  mensaje,
]) satisfies z.ZodType<AccionLandu>;

/** La versión del proyecto que la persona tenía delante al decidir. */
const version = z.number().int().nonnegative();
export const PeticionAccionSchema = z.object({ version, accion: AccionSchema });
export const PeticionLanduSchema = z.object({ version, accion: AccionLanduSchema });

const Correo = z.string().trim().toLowerCase().email('Revisa el correo: le falta algo.').max(200);
export const PedirEnlaceSchema = z.object({ correo: Correo });
/** Los correos que cada persona puede dejar de recibir. Los demás tienen un plazo o piden una decisión. */
export const TIPOS_AVISO = ['retos', 'mensajes', 'ideas', 'licitaciones'] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];
/** Quien se da de alta solo. Lo demás se le pregunta al entrar. */
export const RegistroSchema = z.object({
  parte: z.enum(['cliente', 'proveedor'], 'Elige qué necesitas.'),
  empresa: z.string().trim().min(2, 'Escribe el nombre de tu empresa.').max(160),
  persona: z.string().trim().min(2, 'Escribe tu nombre.').max(120),
  correo: Correo,
});
export type Registro = z.infer<typeof RegistroSchema>;
export const AjustesSchema = z.object({
  avisos: z.partialRecord(z.enum(TIPOS_AVISO), z.boolean()).optional(),
  /** Como lo mandaba la web anterior, por si alguien la tiene abierta. */
  avisarRetos: z.boolean().optional(),
  /** Ya ha visto la bienvenida, o la ha saltado. */
  bienvenida: z.literal(true).optional(),
  /** No quiere ver más la guía del inicio. */
  quitarGuia: z.literal(true).optional(),
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(120).optional(),
});
export type Ajustes = z.infer<typeof AjustesSchema>;
export const EntrarZonaSchema = z.object({ enlace: z.string().regex(/^[\w-]{43}$/) });
export const ConfianzaSchema = z.object({ confianza: z.boolean() });

export const AltaEmpresaSchema = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre de la empresa.').max(160),
  parte: z.enum(['cliente', 'proveedor']),
});
export type AltaEmpresa = z.infer<typeof AltaEmpresaSchema>;
export const AltaAccesoSchema = z.object({
  persona: z.string().trim().min(2, 'Escribe el nombre de la persona.').max(120),
  /** Con correo, la persona recibe avisos y puede pedir ella misma el enlace para entrar. */
  correo: z.union([z.literal(''), Correo]).default(''),
});
export type AltaAcceso = z.infer<typeof AltaAccesoSchema>;

const EntregasSchema = z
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
  .refine((l) => l.every((e, i) => !i || l[i - 1]!.vence <= e.vence), 'Las entregas van por orden de fecha.');
export const AltaProyectoSchema = z.object({
  titulo: z.string().trim().min(3, 'Ponle un título.').max(160),
  resumen: z.string().trim().max(2000),
  condiciones: z.string().trim().max(4000),
  clienteId: id,
  proveedorId: id,
  entregas: EntregasSchema,
});
export type AltaProyecto = z.infer<typeof AltaProyectoSchema>;

// ---------- Retos ----------

const FichaSchema = z.object({
  titulo: z.string().trim().min(3, 'Ponle un título.').max(160),
  descripcion: z.string().trim().min(20, 'Cuenta qué se quiere resolver.').max(4000),
  alcance: z.string().trim().max(4000),
  sector: z.string().trim().max(80),
  zona: z.string().trim().max(80),
  presupuesto: z.string().trim().max(80),
  requisitos: requisitosSchema.default(''),
  persona: PersonaSchema.nullable().default(null),
});
const candidaturaId = id;
const vuelta = z.number().int().positive();
/** Lo que contesta a la prueba quien se presenta. */
const respuestas = z.array(z.string().trim().max(3000, 'Resume cada respuesta en menos de 3.000 caracteres.')).max(12);
export const EntrevistaSchema = z.object({ respuestas });
export const AccionRetoSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('publicar'), version }),
  z.object({ tipo: z.literal('configurar'), criterios: CriteriosSchema, paraTodos: z.boolean() }),
  z.object({ tipo: z.literal('elegir'), candidaturaId, vuelta }),
  z.object({ tipo: z.literal('cerrar'), motivo: texto(1000) }),
  z.object({
    tipo: z.literal('proponer'),
    propuesta: z.object({
      solucion: texto(6000),
      parecido: z.string().trim().max(3000),
      condiciones: z.string().trim().max(3000),
      cuotaMesCent: z.number().int().nonnegative().max(100_000_000),
      entregas: EntregasSchema,
    }),
    respuestas: respuestas.optional(),
  }),
  z.object({ tipo: z.literal('rechazar'), motivo: texto(1000) }),
  z.object({ tipo: z.literal('mensaje'), candidaturaId: candidaturaId.nullable(), texto: texto(4000) }),
]) satisfies z.ZodType<AccionReto>;

/** Al invitar viaja solo el identificador: el nombre lo pone el servicio. */
export type PeticionRetoLandu =
  Exclude<AccionRetoLandu, { tipo: 'invitar' }> | { tipo: 'invitar'; proveedorId: string };
export const PeticionRetoLanduSchema = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('editar'),
    version,
    // Obligatorio decirlo: si faltara, se borraría la prueba.
    ficha: FichaSchema.extend({ persona: PersonaSchema.nullable() }),
    criterios: CriteriosSchema,
    paraTodos: z.boolean(),
  }),
  z.object({ tipo: z.literal('plazo'), proponerAntes: Fecha }),
  z.object({ tipo: z.literal('invitar'), proveedorId: id }),
  z.object({
    tipo: z.literal('evaluar'),
    candidaturaId,
    vuelta,
    resultado: z.enum(['presentada', 'devuelta', 'descartada']),
    motivo: z.string().trim().max(2000),
  }),
  z.object({ tipo: z.literal('pasar'), mensajeId: id, pasa: z.boolean() }),
  z.object({ tipo: z.literal('cerrar'), motivo: texto(1000) }),
  mensaje,
]) satisfies z.ZodType<PeticionRetoLandu>;

export const AltaRetoSchema = z
  .object({
    /** El reto de la web del que sale, si lo hay. */
    entranteId: id.nullable(),
    /** Un cliente ya dado de alta o, si no, el nombre del nuevo. Si viene de la web, se da acceso a quien escribió. */
    clienteId: id.nullable(),
    clienteNuevo: z.string().trim().max(160),
    ficha: FichaSchema,
    paraTodos: z.boolean(),
    /** Sin ellos, lo ve cualquier proveedor. */
    criterios: CriteriosSchema.default(CUALQUIERA),
    proponerAntes: Fecha,
  })
  .refine((a) => a.clienteId || a.clienteNuevo.length > 1, 'Elige el cliente o escribe su nombre.');
export type AltaReto = z.infer<typeof AltaRetoSchema>;

/** Lo que envía desde la web un proveedor que quiere entrar. */
export const SolicitudAltaSchema = z.object({
  /** Lo crea el navegador; repetir un envío con el mismo id no lo duplica. */
  envioId: id,
  empresa: z.string().trim().min(2, 'Escribe el nombre de la empresa.').max(160),
  ...PerfilSchema.shape,
  especialidad: z.string().trim().min(20, 'Cuéntanos en una o dos frases qué sabéis hacer.').max(2000),
  web: z.string().trim().max(200),
  persona: z.string().trim().min(2, 'Escribe tu nombre.').max(120),
  correo: Correo,
  aceptaContacto: z.literal(true, {
    error: 'Necesitamos tu permiso para responderte.',
  }),
});
export type SolicitudAlta = z.infer<typeof SolicitudAltaSchema>;
export const ResolverAltaSchema = z.object({ acepta: z.boolean() });

export interface RetoAbierto {
  /** Solo lo que puede saber quien mira. */
  reto: RetoZona;
  /** Si el proveedor puede enviar una propuesta ahora. */
  puedeProponer: boolean;
  /**
   * Qué candidaturas son de un proveedor Top Landu. Solo para el cliente. La nota exacta o el número de valoraciones
   * no se dan: quien ya conoce a esa empresa la reconocería.
   */
  proveedoresTop: string[];
  /** Lo que se puede descargar de la ficha. */
  archivos: Pick<Archivo, 'id' | 'nombre' | 'bytes'>[];
  /** Si el cliente es Top Landu. Solo para el proveedor. */
  clienteTop: boolean;
}

export interface Yo {
  empresaId: string;
  empresa: string;
  parte: Parte;
  persona: string;
  /** Vacío si Landu dio el acceso sin correo. */
  personaId: string | null;
  papel: Papel;
  /** Lo que ha contado de sí mismo un proveedor: decide qué retos ve. `null` si falta por rellenar. */
  perfil: PerfilProveedor | null;
  /** Lo que ha contado un cliente de su empresa. `null` si falta por rellenar. */
  datos: DatosEmpresa | null;
  /** Se ha registrado sola y Landu aún no la ha admitido: un proveedor no ve retos; un cliente no invita a nadie. */
  enRevision: boolean;
}
/**
 * Versión de las condiciones de uso: el día que figura en la página. Al cambiarla, cada empresa tiene que volver a
 * aceptarlas para seguir en su zona, así que antes hay que avisar con el plazo que prometen. La anterior se conserva
 * en `apps/site/src/components/condiciones`.
 */
export const CONDICIONES_VERSION = '2027-01-02';
/** La versión que tenía delante quien acepta: si ya es otra, no vale. */
export const AceptarCondicionesSchema = z.object({ version: z.string().max(10) });
/** Lo que contesta el servicio a todo lo demás hasta que la empresa acepta las condiciones. */
export const FALTAN_CONDICIONES = 428;
export interface CondicionesZona {
  version: string;
  aceptadas: boolean;
  empresa: string;
  parte: Parte;
  persona: string;
  /** Solo un responsable acepta por la empresa. */
  puede: boolean;
}

export interface InicioZona {
  yo: Yo;
  tareas: Tarea[];
  proyectos: ResumenProyecto[];
  reputacion: Reputacion;
  tareasRetos: TareaReto[];
  retos: ResumenReto[];
  /** Si se pueden adjuntar archivos. */
  archivos: boolean;
  /** Los correos que le pueden llegar y si los quiere. `null` si la persona no tiene correo dado de alta. */
  avisos: Partial<Record<TipoAviso, boolean>> | null;
  /** Si el asistente está encendido. */
  asistente: boolean;
  /** Si se puede contar un reto hablando. */
  voz: boolean;
  /** Ideas de la empresa que esperan una decisión. Solo para sus responsables. */
  ideasPorDecidir: number;
  /** La dirección para conectar Claude o ChatGPT. `null` si no está encendida o la persona no tiene correo. */
  conexion: string | null;
  /** Si es la primera vez que entra y hay que darle la bienvenida. */
  bienvenida: boolean;
  /** Cuántos retos hay abiertos, para el proveedor que Landu aún no ha admitido. Nada más de ellos. */
  retosEnEspera: number;
  /** Lo que le queda por hacer para empezar. Vacío si ya está o si ha quitado la guía. */
  primerosPasos: PrimerPaso[];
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
  /** Correos que pueden pedir su enlace para entrar. */
  correos: string[];
  /** De un proveedor, lo que ha contado de sí mismo. */
  perfil: PerfilProveedor | null;
  reputacion: ReputacionPublica;
}
export interface PlataformaPanel {
  empresas: EmpresaPanel[];
  proyectos: (ResumenProyecto & { cliente: string })[];
  /** Proyectos con una incidencia en mediación, también mientras se contesta a la salida propuesta. */
  mediaciones: Proyecto[];
  /** Con una petición de cancelar sin contestar. */
  cancelaciones: Proyecto[];
  retos: RetoZona[];
  /** Lo que le toca a Landu en los retos. */
  tareasRetos: TareaReto[];
  /** Los que han adjuntado los clientes, con el reto o el envío al que pertenecen. */
  archivos: (Archivo & { entranteId: string; retoId: string | null })[];
  /** Retos llegados de la web que todavía no se han abierto en la plataforma. */
  entrantes: RetoEntranteResumen[];
  solicitudes: (Pick<SolicitudAlta, 'empresa' | 'persona' | 'correo' | 'web' | 'especialidad'> & {
    id: string;
    perfil: PerfilProveedor | null;
    parte: Parte;
    /** Se ha registrado sola: ya entra, con límites. */
    registrada: boolean;
    recibidaAt: string;
  })[];
  /** Si hay correo configurado: si no, los enlaces hay que copiarlos a mano. */
  hayCorreo: boolean;
}
/** Lo justo para preparar la ficha anónima. */
export type RetoEntranteResumen = {
  id: string;
  /** La empresa, si lo ha contado desde su zona. */
  clienteId: string | null;
  /** Si sale de una idea ya trabajada por el cliente. */
  titulo: string;
  alcance: string;
  /** Lo que ha pedido el cliente al decidir que se busque fuera. */
  busqueda: Busqueda | null;
} & Pick<RetoEntrante, 'empresa' | 'nombre' | 'email' | 'descripcion' | 'sector' | 'provincia' | 'presupuesto'>;
