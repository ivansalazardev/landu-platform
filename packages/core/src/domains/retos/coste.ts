/**
 * Coste anual de un reto a partir de las cifras que da la propia empresa.
 * Solo aritmética: ninguna cifra se estima ni se rellena por defecto.
 */

/** Semanas y meses con actividad al año. Se muestran siempre junto al resultado. */
export const SEMANAS_ACTIVAS = 46;
export const MESES_ACTIVOS = 11;

export const TIPOS_RETO = ['tareas', 'ventas', 'paradas', 'errores', 'datos', 'otro'] as const;
export type TipoReto = (typeof TIPOS_RETO)[number];

export const NOMBRE_TIPO: Record<TipoReto, string> = {
  tareas: 'Tareas a mano',
  ventas: 'Ventas y clientes',
  paradas: 'Paradas e incidencias',
  errores: 'Errores y reclamaciones',
  datos: 'Datos e informes',
  otro: 'Otro reto',
};

export type Cifras = Record<string, number | null | undefined>;

export const CIFRAS_POR_TIPO = {
  tareas: ['personas', 'horasSemana', 'costeHoraPersona'],
  ventas: ['ventasPerdidasMes', 'margenVenta'],
  paradas: ['paradasMes', 'horasPorParada', 'costeHora'],
  errores: ['erroresMes', 'costeError', 'horasMes', 'costeHoraPersona'],
  datos: ['personas', 'horasSemana', 'costeHoraPersona'],
  otro: ['horasMes', 'costeHoraPersona', 'otrosGastosMes'],
} as const satisfies Record<TipoReto, readonly string[]>;

/** Devuelve euros al año, o `null` si falta alguna cifra o no es válida. */
export function calcularCosteAnual(problema: TipoReto, cifras: Cifras): number | null {
  const v: Record<string, number> = {};
  for (const clave of CIFRAS_POR_TIPO[problema]) {
    const n = cifras[clave];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return null;
    v[clave] = n;
  }
  switch (problema) {
    case 'tareas':
    case 'datos':
      return Math.round(v.personas! * v.horasSemana! * v.costeHoraPersona! * SEMANAS_ACTIVAS);
    case 'ventas':
      return Math.round(v.ventasPerdidasMes! * v.margenVenta! * MESES_ACTIVOS);
    case 'paradas':
      return Math.round(v.paradasMes! * v.horasPorParada! * v.costeHora! * MESES_ACTIVOS);
    case 'errores':
      return Math.round(
        (v.erroresMes! * v.costeError! + v.horasMes! * v.costeHoraPersona!) * MESES_ACTIVOS,
      );
    case 'otro':
      return Math.round((v.horasMes! * v.costeHoraPersona! + v.otrosGastosMes!) * MESES_ACTIVOS);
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
