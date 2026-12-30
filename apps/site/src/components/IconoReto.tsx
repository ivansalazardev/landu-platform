import type { TipoReto } from '@landu/core';
import type { ReactNode } from 'react';

const ICONOS: Record<TipoReto, ReactNode> = {
  tareas: (
    <>
      <path d="M5 8h13v18H5z" />
      <path className="mueve" d="M14 14h13v13H14z" />
    </>
  ),
  ventas: (
    <>
      <path d="M4 27h24" />
      <path className="traza" pathLength={1} d="M5 21l7-6 5 4 10-12" />
      <path d="M20 7h7v7" />
    </>
  ),
  paradas: (
    <>
      <circle cx="16" cy="16" r="11.5" />
      <path className="late" d="M13 11.5v9M19 11.5v9" />
    </>
  ),
  errores: (
    <g className="gira">
      <path d="M26 11a11 11 0 10 1.5 6" />
      <path d="M27 4.500v7h-7" />
    </g>
  ),
  datos: (
    <>
      <path className="crece" d="M8 27v-8" />
      <path className="crece" d="M16 27V6" />
      <path className="crece" d="M24 27V13" />
    </>
  ),
  otro: <path className="late" d="M16 4l3.2 8.800L28 16l-8.8 3.200L16 28l-3.2-8.800L4 16l8.8-3.200z" />,
};

export function IconoReto({ tipo }: { tipo: TipoReto }) {
  return (
    <svg className="icono" viewBox="0 0 32 32" aria-hidden="true">
      {ICONOS[tipo]}
    </svg>
  );
}
