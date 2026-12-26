import { z } from 'zod';

const opcional = (max: number) => z.string().trim().max(max).default('');

/** Reto que envía una empresa industrial desde la web pública. */
export const RetoEntranteSchema = z.object({
  problema: z.enum(['produccion', 'mantenimiento', 'calidad', 'papeleo']),
  descripcion: z
    .string()
    .trim()
    .min(20, 'Cuéntalo en una o dos frases para que podamos entenderlo.')
    .max(2000, 'Resúmelo en menos de 2.000 caracteres.'),
  intentos: opcional(2000),
  cifras: z.record(z.string(), z.number().nonnegative()),
  costeAnualEur: z.number().int().nonnegative().nullable(),
  quienDecide: opcional(120),
  presupuesto: z.enum(['', 'menos_15', '15_40', '40_100', 'mas_100', 'no_se']),
  fechaDecision: z.enum(['', 'menos_3', '3_6', 'mas_6', 'sin_fecha']),
  provincia: opcional(60),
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
