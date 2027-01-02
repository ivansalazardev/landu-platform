import { z } from 'zod';

/** Los planes de proyecto que se envían por correo, con su título. */
export const PLANES = {
  'pedidos-por-correo': 'Copiamos cada pedido del correo a nuestro programa',
  'albaranes-y-facturas': 'Cuadramos a mano pedidos, albaranes y facturas',
  'presupuestos-rapidos': 'Los presupuestos tardan una semana en salir',
  'partes-de-trabajo': 'Los partes se rellenan en papel y luego hay que teclearlos',
  'datos-de-varias-sedes': 'Cada sede lleva sus datos y el informe tarda días',
  'existencias-y-compras': 'Las existencias no cuadran y compramos a ojo',
  'planificar-produccion': 'Planificamos el trabajo en una hoja de cálculo que solo entiende una persona',
  'reclamaciones-y-trazabilidad': 'Ante una reclamación tardamos días en saber qué pasó',
} as const;
export type NombrePlan = keyof typeof PLANES;

/** Lo que se acepta al pulsar el botón de la página del plan. Si cambia el texto, cambia también la versión: queda guardada con el permiso. */
export const NOVEDADES = {
  version: '2027-01-02',
  texto:
    'Recibe en tu correo novedades y comunicaciones comerciales de Landu. Puedes darte de baja cuando quieras desde esta misma página.',
} as const;

export const PedirPlanSchema = z.object({
  /** Lo crea el navegador; repetir un envío con el mismo id no manda otro correo. */
  envioId: z.string().uuid(),
  plan: z.enum(Object.keys(PLANES) as [NombrePlan, ...NombrePlan[]]),
  correo: z.string().trim().email('Revisa el correo: le falta algo.').max(200),
});
export type PedirPlan = z.infer<typeof PedirPlanSchema>;

export const AbrirPlanSchema = z.object({ enlace: z.string().min(20).max(100) });
export const NovedadesPlanSchema = AbrirPlanSchema.extend({ quiere: z.boolean() });

export interface PlanAbierto {
  plan: NombrePlan;
  /** Si ha dado permiso para recibir novedades. */
  novedades: boolean;
}

/** Quien ha pedido un plan y, desde el enlace de su correo, ha dado permiso para recibir novedades. */
export interface Interesado {
  correo: string;
  plan: NombrePlan;
  desde: string;
}
