import type { RetoPanel, RevisionReto } from '@landu/contracts';
import { CIFRAS_POR_PROBLEMA, type ProblemaPlanta } from '@landu/core';
import { PROBLEMAS } from './problemas';

/** Punto de partida: lo que contó la empresa y lo que se suele recomendar. */
export function revisionInicial({ reto, revision }: RetoPanel): RevisionReto {
  if (revision) return revision;
  return {
    descripcion: reto.descripcion,
    cifras: reto.cifras,
    quienDecide: reto.quienDecide,
    presupuesto: reto.presupuesto,
    fechaDecision: reto.fechaDecision,
    soluciones: PROBLEMAS[reto.problema].soluciones,
    preguntas: PROBLEMAS[reto.problema].preguntas,
    ayudas: [],
    comentario: '',
  };
}

export function cifrasComoTexto(problema: ProblemaPlanta, cifras: Record<string, number>) {
  return Object.fromEntries(
    CIFRAS_POR_PROBLEMA[problema].map((c) => [
      c,
      cifras[c] === undefined ? '' : String(cifras[c]).replace('.', ','),
    ]),
  );
}

export type Situacion = 'fuera_de_plazo' | 'pendiente' | 'entregada' | 'archivado';

export function situacion(r: RetoPanel, ahora = new Date()): Situacion {
  if (r.archivado) return 'archivado';
  if (r.hojaEntregadaAt) return 'entregada';
  return ahora > finDelDia(r.responderAntes) ? 'fuera_de_plazo' : 'pendiente';
}

/** El plazo acaba al terminar el día, no a la hora en la que llegó el reto. */
function finDelDia(iso: string): Date {
  const d = new Date(iso);
  d.setHours(23, 59, 59, 999);
  return d;
}

const ORDEN: Situacion[] = ['fuera_de_plazo', 'pendiente', 'entregada', 'archivado'];

/** Primero lo que hay que responder, por plazo; después lo entregado, lo más reciente arriba. */
export function ordenar(retos: RetoPanel[], ahora = new Date()): RetoPanel[] {
  return [...retos].sort((a, b) => {
    const sa = ORDEN.indexOf(situacion(a, ahora));
    const sb = ORDEN.indexOf(situacion(b, ahora));
    if (sa !== sb) return sa - sb;
    return sa < 2
      ? a.responderAntes.localeCompare(b.responderAntes)
      : b.recibidoAt.localeCompare(a.recibidoAt);
  });
}
