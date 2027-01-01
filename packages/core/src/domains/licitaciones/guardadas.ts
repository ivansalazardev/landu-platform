const DIA = 86_400_000;
/** Con una semana todavía da tiempo a preparar la oferta; el segundo es para no olvidarse de presentarla. */
export const AVISAR_DIAS = [7, 2] as const;

const momentos = (cierra: string): Date[] => AVISAR_DIAS.map((d) => new Date(Date.parse(cierra) - d * DIA));

/** Cuándo se avisará de aquí en adelante. Vacío si ya queda menos que en el último aviso. */
export const avisosQueFaltan = (cierra: string, ahora: Date): Date[] => momentos(cierra).filter((m) => m > ahora);

/**
 * El aviso que toca ahora y todavía no ha salido, si hay alguno. No se avisa de lo que ya se veía al guardarla. Si el
 * organismo amplía el plazo, se vuelve a avisar con el nuevo.
 */
export function avisoQueToca(
  g: { cierra: string; guardadaAt: Date; avisadaAt: Date | null },
  ahora: Date,
): Date | undefined {
  if (!g.cierra || new Date(g.cierra) <= ahora) return undefined;
  // Si han pasado los dos sin salir ninguno, vale solo el último.
  return momentos(g.cierra)
    .filter((m) => m <= ahora && m > g.guardadaAt && !(g.avisadaAt && g.avisadaAt >= m))
    .at(-1);
}

/** Entra en la última semana: se enseña como pendiente aunque no haya correo. */
export const cierraPronto = (cierra: string, ahora: Date): boolean =>
  new Date(cierra) > ahora && momentos(cierra)[0]! <= ahora;
