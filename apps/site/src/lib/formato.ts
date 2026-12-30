/** Euros sin decimales. Agrupa también los miles de cuatro cifras, que `es-ES` deja sin punto. */
export function euros(n: number): string {
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' } as Intl.NumberFormatOptions).format(n)}\u00A0€`;
}

/** «26 de diciembre de 2026», a partir de AAAA-MM-DD. */
export const fechaLarga = (dia: string) =>
  new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(dia));
