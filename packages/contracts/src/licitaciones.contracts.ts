import type { Licitacion, ResumenLicitacion } from '@landu/core';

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
