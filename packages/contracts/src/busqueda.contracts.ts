import { FUERA_DE_ESPANA, type Busqueda, type Criterios, type PedidoPersona, type PerfilProveedor } from '@landu/core';
import { z } from 'zod';
import { RetoEntranteSchema } from './retos.contracts.js';

export const Fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha.')
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
  }, 'Esa fecha no existe.');

/** Las 52 provincias, como se escriben en toda la plataforma: con ellas se decide a quién le llega un reto. */
export const PROVINCIAS = [
  'A Coruña',
  'Álava',
  'Albacete',
  'Alicante',
  'Almería',
  'Asturias',
  'Ávila',
  'Badajoz',
  'Barcelona',
  'Bizkaia',
  'Burgos',
  'Cáceres',
  'Cádiz',
  'Cantabria',
  'Castellón',
  'Ceuta',
  'Ciudad Real',
  'Córdoba',
  'Cuenca',
  'Gipuzkoa',
  'Girona',
  'Granada',
  'Guadalajara',
  'Huelva',
  'Huesca',
  'Illes Balears',
  'Jaén',
  'La Rioja',
  'Las Palmas',
  'León',
  'Lleida',
  'Lugo',
  'Madrid',
  'Málaga',
  'Melilla',
  'Murcia',
  'Navarra',
  'Ourense',
  'Palencia',
  'Pontevedra',
  'Salamanca',
  'Santa Cruz de Tenerife',
  'Segovia',
  'Sevilla',
  'Soria',
  'Tarragona',
  'Teruel',
  'Toledo',
  'Valencia',
  'Valladolid',
  'Zamora',
  'Zaragoza',
] as const;
const provincia: z.ZodType<string> = z.enum(PROVINCIAS);

export const CriteriosSchema = z.object({
  solucion: z.enum(['cualquiera', 'aplicacion', 'proyecto']),
  ambito: z.enum(['zona', 'nacional', 'internacional']),
  provincias: z.array(provincia).max(PROVINCIAS.length),
  trabajo: z.enum(['cualquiera', 'remoto', 'presencial']),
  tipo: z.enum(['cualquiera', 'empresa', 'freelance']),
  experiencia: z.enum(['cualquiera', 'senior']),
  inicio: z.enum(['cualquiera', 'pronto', 'trimestre']),
}) satisfies z.ZodType<Criterios>;

const habilidades = z
  .array(z.string().trim().min(1).max(60, 'Cada cosa, en pocas palabras y separada por comas.'))
  .max(20, 'Quédate con las veinte más importantes.');
export const CASOS_MAX = 6;
export const PersonaSchema = z.object({
  habilidades: habilidades.min(1, 'Di al menos una cosa que tiene que saber hacer.'),
  dedicacion: z.string().trim().max(160),
  caso: z.string().trim().max(3000, 'Resume el caso en menos de 3.000 caracteres.'),
  preguntas: z
    .array(z.string().trim().min(5, 'Escribe la pregunta completa.').max(300, 'Haz las preguntas más cortas.'))
    .min(1, 'Pon al menos una pregunta.')
    .max(6, 'Con seis preguntas basta: se tienen que poder contestar en menos de una hora.'),
}) satisfies z.ZodType<PedidoPersona>;

export const PerfilSchema = z.object({
  ofrece: z.enum(['proyectos', 'software', 'ambos']),
  tipo: z.enum(['empresa', 'freelance']),
  provincia: z.union([provincia, z.literal(FUERA_DE_ESPANA)], {
    error: 'Elige dónde estáis.',
  }),
  trabajo: z.enum(['ambos', 'remoto', 'presencial']),
  anos: z.number({ error: 'Escribe cuántos años.' }).int('Escribe años enteros.').min(0).max(80),
  habilidades: habilidades.default([]),
  casos: z
    .array(
      z.object({
        problema: z.string().trim().min(10, 'Cuenta qué pasaba en una frase.').max(300),
        solucion: z.string().trim().min(10, 'Cuenta qué hiciste y cómo quedó.').max(1000),
      }),
    )
    .max(CASOS_MAX)
    .default([]),
}) satisfies z.ZodType<PerfilProveedor>;

/** Lo que un cliente cuenta de su empresa. No lo ven los proveedores. */
export const DatosEmpresaSchema = z.object({
  sector: RetoEntranteSchema.shape.sector,
  provincia: z.union([provincia, z.literal('')]),
});
export type DatosEmpresa = z.infer<typeof DatosEmpresaSchema>;

export const requisitosSchema = z.string().trim().max(1000, 'Resúmelo en menos de 1.000 caracteres.');
export const BusquedaSchema = z.object({
  persona: PersonaSchema.nullable().default(null),
  criterios: CriteriosSchema,
  paraTodos: z.boolean(),
  invitados: z.array(z.string().uuid()).max(20, 'Elige veinte como mucho.'),
  sector: RetoEntranteSchema.shape.sector,
  provincia: z.union([z.literal(''), provincia]),
  presupuesto: RetoEntranteSchema.shape.presupuesto,
  requisitos: requisitosSchema,
  proponerAntes: Fecha,
}) satisfies z.ZodType<Busqueda>;

// ---------- Archivos de una idea ----------

const MB = 1024 * 1024;
const NORMAL = 25 * MB;
/** Si sube, también los topes del antivirus y del proxy: ver infra/producto/README.md. */
const VIDEO = 50 * MB;
export const TOPE_VIDEO_MB = VIDEO / MB;
/** Lo que se puede adjuntar y hasta qué tamaño. Nada que se ejecute al abrirlo en un navegador (HTML, SVG). */
export const ARCHIVOS: Record<string, { tipo: string; tope: number; seVe?: boolean }> = {
  pdf: { tipo: 'application/pdf', tope: NORMAL },
  png: { tipo: 'image/png', tope: NORMAL, seVe: true },
  jpg: { tipo: 'image/jpeg', tope: NORMAL, seVe: true },
  jpeg: { tipo: 'image/jpeg', tope: NORMAL, seVe: true },
  webp: { tipo: 'image/webp', tope: NORMAL, seVe: true },
  gif: { tipo: 'image/gif', tope: NORMAL, seVe: true },
  heic: { tipo: 'image/heic', tope: NORMAL },
  mp4: { tipo: 'video/mp4', tope: VIDEO, seVe: true },
  webm: { tipo: 'video/webm', tope: VIDEO, seVe: true },
  mov: { tipo: 'video/quicktime', tope: VIDEO },
  mp3: { tipo: 'audio/mpeg', tope: NORMAL, seVe: true },
  m4a: { tipo: 'audio/mp4', tope: NORMAL, seVe: true },
  wav: { tipo: 'audio/wav', tope: NORMAL, seVe: true },
  txt: { tipo: 'text/plain', tope: NORMAL },
  csv: { tipo: 'text/csv', tope: NORMAL },
  docx: { tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', tope: NORMAL },
  xlsx: { tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', tope: NORMAL },
  pptx: { tipo: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', tope: NORMAL },
  odt: { tipo: 'application/vnd.oasis.opendocument.text', tope: NORMAL },
  ods: { tipo: 'application/vnd.oasis.opendocument.spreadsheet', tope: NORMAL },
  dwg: { tipo: 'application/octet-stream', tope: NORMAL },
  dxf: { tipo: 'application/octet-stream', tope: NORMAL },
  step: { tipo: 'application/octet-stream', tope: NORMAL },
  zip: { tipo: 'application/zip', tope: NORMAL },
};
export const ARCHIVOS_POR_IDEA = 20;
export const extension = (nombre: string) => /\.([a-z0-9]{1,5})$/i.exec(nombre)?.[1]?.toLowerCase() ?? '';
export const NombreArchivoSchema = z
  .string()
  .trim()
  .min(3)
  .max(160, 'El nombre del archivo es demasiado largo.')
  // Ni saltos de línea ni rutas: acaba en una cabecera.
  .refine((n) => !/[\p{Cc}\p{Cf}/\\]/u.test(n), 'Cambia el nombre del archivo: lleva algún carácter raro.')
  .refine((n) => extension(n) in ARCHIVOS, 'Ese tipo de archivo no se puede adjuntar.');
/** Por qué no se puede adjuntar. Vacío si se puede. */
export function faltaEnArchivo(nombre: string, bytes: number): string {
  const n = NombreArchivoSchema.safeParse(nombre);
  if (!n.success) return n.error.issues[0]!.message;
  const { tope } = ARCHIVOS[extension(n.data)]!;
  if (!bytes) return 'El archivo está vacío.';
  if (bytes <= tope) return '';
  const consejo = tope === VIDEO ? ' Recórtalo o grábalo con menos calidad.' : '';
  return `Pesa demasiado: el máximo para este tipo son ${tope / MB} MB.${consejo}`;
}
/** Con qué nombre lo verán los proveedores. `null`: no lo ven. */
export const CompartirSchema = z.object({ nombre: z.string().trim().min(2).max(80).nullable() });
