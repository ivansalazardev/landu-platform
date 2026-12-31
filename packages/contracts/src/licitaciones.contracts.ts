import type { Licitacion, ResumenLicitacion, SituacionLicitacion } from '@landu/core';

export interface ListaLicitaciones {
  /** Solo las que admiten ofertas. */
  abiertas: ResumenLicitacion[];
  /** Las que Landu explicó y ya no admiten ofertas. */
  cerradas: ResumenLicitacion[];
  /** Última vez que se leyó entera la fuente oficial. `null`: solo está la selección hecha a mano. */
  comprobada: string | null;
}
export interface FichaLicitacion {
  licitacion: Licitacion;
  parecidas: ResumenLicitacion[];
}
/** Las que ha guardado un proveedor. Siguen ahí al cerrarse, para saber en qué quedaron. */
export interface GuardadasZona {
  guardadas: { licitacion: ResumenLicitacion; situacion: SituacionLicitacion; avisos: string[] }[];
  /** `false`: no hay a quién escribir, así que no se promete ningún correo. */
  porCorreo: boolean;
}
