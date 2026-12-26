import { z } from 'zod';

const opcional = (max: number) => z.string().trim().max(max).default('');

const CifrasSchema = z.record(
  z.string().max(40),
  z.number().nonnegative().max(1_000_000, 'Esta cifra parece demasiado alta. Revísala.'),
);
const PresupuestoSchema = z.enum(['', 'menos_15', '15_40', '40_100', 'mas_100', 'no_se']);
const FechaDecisionSchema = z.enum(['', 'menos_3', '3_6', 'mas_6', 'sin_fecha']);

/** Reto que envía una empresa de cualquier sector desde la web pública. */
export const RetoEntranteSchema = z.object({
  /** Lo crea el navegador; repetir un envío con el mismo id no duplica el reto. */
  envioId: z.string().uuid(),
  problema: z.enum(['tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro']),
  descripcion: z
    .string()
    .trim()
    .min(20, 'Cuéntalo en una o dos frases para que podamos entenderlo.')
    .max(2000, 'Resúmelo en menos de 2.000 caracteres.'),
  intentos: opcional(2000),
  cifras: CifrasSchema,
  costeAnualEur: z.number().int().nonnegative().nullable(),
  quienDecide: opcional(120),
  presupuesto: PresupuestoSchema,
  fechaDecision: FechaDecisionSchema,
  provincia: opcional(60),
  sector: z.enum([
    '',
    'industria',
    'servicios',
    'comercio',
    'logistica',
    'construccion',
    'salud',
    'turismo',
    'otro',
  ]),
  plantilla: z.enum(['', '1_19', '20_49', '50_249', '250_mas']),
  /** Firmar o empezar antes de solicitar puede hacer perder algunas ayudas públicas. */
  yaComprometido: z.enum(['', 'no', 'si']),
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(120),
  empresa: z.string().trim().min(2, 'Escribe el nombre de la empresa.').max(160),
  email: z.string().trim().email('Revisa el correo: le falta algo.').max(200),
  telefono: opcional(40),
  aceptaContacto: z.literal(true, {
    errorMap: () => ({ message: 'Necesitamos tu permiso para responderte.' }),
  }),
});
export type RetoEntrante = z.infer<typeof RetoEntranteSchema>;

export const AyudaHojaSchema = z.object({
  nombre: z.string().trim().min(1, 'Ponle nombre a la ayuda.').max(160),
  nota: z.string().trim().max(600),
  /** Solo https: el enlace lo abre el cliente. */
  enlace: z.union([z.literal(''), z.string().url().startsWith('https://').max(500)]),
  /** Fecha AAAA-MM-DD en la que alguien la comprobó. */
  comprobada: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type AyudaHoja = z.infer<typeof AyudaHojaSchema>;

/** Lo que una persona corrige y añade antes de devolver la hoja. */
export const RevisionRetoSchema = z.object({
  descripcion: z.string().trim().max(2000),
  cifras: CifrasSchema,
  quienDecide: opcional(120),
  presupuesto: PresupuestoSchema,
  fechaDecision: FechaDecisionSchema,
  soluciones: z.array(z.string().trim().min(1).max(600)).max(10),
  preguntas: z.array(z.string().trim().min(1).max(600)).max(12),
  ayudas: z.array(AyudaHojaSchema).max(10),
  comentario: opcional(2000),
});
export type RevisionReto = z.infer<typeof RevisionRetoSchema>;

export interface RetoPanel {
  id: string;
  recibidoAt: string;
  responderAntes: string;
  reto: Omit<RetoEntrante, 'envioId'>;
  revision: RevisionReto | null;
  archivado: boolean;
  hojaToken: string | null;
  hojaEntregadaAt: string | null;
}

/** Hoja que abre el cliente. No lleva datos de contacto. */
export interface HojaEntregada {
  empresa: string;
  problema: RetoEntrante['problema'];
  entregadaAt: string;
  revision: RevisionReto;
}
