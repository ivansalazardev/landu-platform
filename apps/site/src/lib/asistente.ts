import { MAXIMO_CHARLA, type Borrador, type PeticionAsistente } from '@landu/contracts';

/** Se recuerda si ya está enviado: al recargar no puede volver a salir como pendiente. */
export type BorradorGuardado = Borrador & {
  id: string;
  enviado?: boolean;
  /** Lo que se le dice a la persona cuando ya está enviado. */
  hecho?: string;
};
export interface Turno {
  id: string;
  de: 'yo' | 'asistente';
  texto: string;
  borradores: BorradorGuardado[];
}

/** El servicio no guarda nada: para poder corregir un borrador, el asistente tiene que volver a leerlo. */
function contado({ id: _, hecho: __, enviado, ...b }: BorradorGuardado): string {
  return `Borrador (${enviado ? 'enviado por la persona' : 'sin enviar'}): ${JSON.stringify(b)}`;
}
/** Lo último de la conversación que cabe en una petición. Empieza siempre por algo que dijo la persona. */
export function recortar(turnos: Omit<Turno, 'id'>[]): PeticionAsistente['mensajes'] {
  let cabe = MAXIMO_CHARLA;
  const ultimos = turnos
    .slice(-20)
    .map((t) => ({ de: t.de, texto: [t.texto, ...t.borradores.map(contado)].join('\n\n') }))
    .reverse()
    .filter((t) => (cabe -= t.texto.length) >= 0)
    .reverse();
  return ultimos.slice(ultimos.findIndex((t) => t.de === 'yo'));
}
