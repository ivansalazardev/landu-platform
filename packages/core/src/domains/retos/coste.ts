/**
 * Coste anual de un problema de planta a partir de las cifras que da la propia empresa.
 * Solo aritmética: ninguna cifra se estima ni se rellena por defecto.
 */

/** Semanas y meses con actividad al año. Se muestran siempre junto al resultado. */
export const SEMANAS_ACTIVAS = 46;
export const MESES_ACTIVOS = 11;

export const PROBLEMAS_PLANTA = ['produccion', 'mantenimiento', 'calidad', 'papeleo'] as const;
export type ProblemaPlanta = (typeof PROBLEMAS_PLANTA)[number];

export type Cifras = Record<string, number | null | undefined>;

export const CIFRAS_POR_PROBLEMA = {
  produccion: ['maquinas', 'horasParadaSemana', 'costeHora'],
  mantenimiento: ['averiasMes', 'horasPorAveria', 'costeHora'],
  calidad: ['piezasMes', 'costePieza', 'horasMes', 'costeHoraPersona'],
  papeleo: ['personas', 'horasSemana', 'costeHoraPersona'],
} as const satisfies Record<ProblemaPlanta, readonly string[]>;

/** Devuelve euros al año, o `null` si falta alguna cifra o no es válida. */
export function calcularCosteAnual(problema: ProblemaPlanta, cifras: Cifras): number | null {
  const v: Record<string, number> = {};
  for (const clave of CIFRAS_POR_PROBLEMA[problema]) {
    const n = cifras[clave];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return null;
    v[clave] = n;
  }
  switch (problema) {
    case 'produccion':
      return Math.round(v.maquinas! * v.horasParadaSemana! * v.costeHora! * SEMANAS_ACTIVAS);
    case 'mantenimiento':
      return Math.round(v.averiasMes! * v.horasPorAveria! * v.costeHora! * MESES_ACTIVOS);
    case 'calidad':
      return Math.round(
        (v.piezasMes! * v.costePieza! + v.horasMes! * v.costeHoraPersona!) * MESES_ACTIVOS,
      );
    case 'papeleo':
      return Math.round(v.personas! * v.horasSemana! * v.costeHoraPersona! * SEMANAS_ACTIVAS);
  }
}

/** Lee un número escrito a la española: «1.250,5», «1250», «2,5» o «2.5». */
export function leerNumero(texto: string): number | null {
  const limpio = texto.replace(/[\s€]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpio)) {
    return Number(limpio.replace(/\./g, '').replace(',', '.'));
  }
  if (/^\d+([.,]\d+)?$/.test(limpio)) return Number(limpio.replace(',', '.'));
  return null;
}
