/**
 * Un reto solo se envía a proveedores si tiene cinco cosas. Si falta alguna,
 * sigue siendo una conversación.
 */
export const REQUISITOS_RETO = ['problema', 'coste', 'responsable', 'presupuesto', 'fecha'] as const;
export type RequisitoReto = (typeof REQUISITOS_RETO)[number];

export const MIN_CARACTERES_PROBLEMA = 20;

export interface DatosReto {
  descripcion: string;
  costeAnualEur: number | null;
  quienDecide: string;
  presupuesto: string;
  fechaDecision: string;
}

export function requisitosPendientes(reto: DatosReto): RequisitoReto[] {
  const cumple: Record<RequisitoReto, boolean> = {
    problema: reto.descripcion.trim().length >= MIN_CARACTERES_PROBLEMA,
    coste: reto.costeAnualEur !== null && reto.costeAnualEur > 0,
    responsable: reto.quienDecide.trim().length > 0,
    presupuesto: reto.presupuesto !== '' && reto.presupuesto !== 'no_se',
    fecha: reto.fechaDecision !== '' && reto.fechaDecision !== 'sin_fecha',
  };
  return REQUISITOS_RETO.filter((r) => !cumple[r]);
}
