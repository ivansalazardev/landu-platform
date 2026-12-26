/** Euros sin decimales. Agrupa también los miles de cuatro cifras, que `es-ES` deja sin punto. */
export function euros(n: number): string {
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' } as Intl.NumberFormatOptions).format(n)}\u00A0€`;
}
