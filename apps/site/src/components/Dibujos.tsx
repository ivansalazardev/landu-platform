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

const Hoja = ({ x, clase, barras }: { x: number; clase: string; barras: number[] }) => (
  <g className={clase}>
    <rect x={x} y="70" width="112" height="170" rx="6" fill="#fff" />
    <circle cx={x + 24} cy="96" r="10" fill="#0e4d58" />
    <rect x={x + 42} y="91" width="52" height="10" rx="5" fill="#c9dcdc" />
    {barras.map((b, i) => (
      <g key={i}>
        <rect x={x + 14} y={126 + i * 34} width="84" height="12" rx="6" fill="#e8eeed" />
        <rect
          className="barra"
          x={x + 14}
          y={126 + i * 34}
          width={b}
          height="12"
          rx="6"
          fill={clase.includes('elegida') ? '#1fa383' : '#8fb4b6'}
        />
      </g>
    ))}
  </g>
);

/** Cada dibujo se ve terminado sin animación; al entrar en pantalla se reproduce una vez. */
export const PASOS = [
  {
    titulo: 'Eliges',
    texto: 'Dos o tres opciones comparadas por lo mismo: coste a tres años, plazo y resultado comprometido.',
    fondo: '#6fe3c4',
    dibujo: (
      <>
        <Hoja x={22} clase="opcion" barras={[70, 52, 36]} />
        <Hoja x={266} clase="opcion" barras={[44, 74, 40]} />
        <Hoja x={144} clase="opcion elegida" barras={[50, 40, 80]} />
        <g className="sello">
          <circle cx="248" cy="58" r="21" fill="#ff7f5c" />
          <path d="M238 58l7 8 14-16" stroke="#fff" strokeWidth="5" fill="none" />
        </g>
      </>
    ),
  },
  {
    titulo: 'Firmas',
    texto: 'Un acuerdo con entregas, fechas y qué ocurre si algo no se cumple.',
    fondo: '#ff8d6d',
    dibujo: (
      <>
        <path d="M110 34h142l44 44v200H110z" fill="#fff" />
        <path d="M252 34l44 44h-44z" fill="#f3c5b5" />
        {[78, 102, 126, 150].map((y, i) => (
          <rect key={y} x="134" y={y} width={[92, 138, 126, 138][i]} height="9" rx="4.5" fill="#d9e4e4" />
        ))}
        <path d="M134 242h138" stroke="#8fb4b6" strokeWidth="2" />
        <path
          className="firma"
          pathLength={1}
          d="M140 228c14-44 26-46 22-14s-8 22 8-4 18-8 14 6 12 4 20-10 14-2 12 8 20-4 42-14"
          stroke="#0e4d58"
          strokeWidth="5"
          fill="none"
        />
        <g className="pluma">
          <path d="M258 200l52-74 20 14-52 74-24 10z" fill="#111315" />
          <path d="M258 200l20 14-24 10z" fill="#6fe3c4" />
        </g>
      </>
    ),
  },
  {
    titulo: 'Se pone en marcha',
    texto: 'Cada pago va ligado a una entrega que tú das por buena.',
    fondo: '#f6e3c8',
    dibujo: (
      <>
        <path d="M50 206h300" stroke="#cdb592" strokeWidth="10" />
        <path className="avance" pathLength={1} d="M50 206h300" stroke="#1fa383" strokeWidth="10" />
        {[80, 200, 320].map((x, i) => (
          <g key={x}>
            <g className={`paquete e${i}`}>
              <path d={`M${x - 34} 96l34-16 34 16v40l-34 16-34-16z`} fill="#ff7f5c" />
              <path d={`M${x} 112l34-16v40l-34 16z`} fill="#d25a3b" />
              <path d={`M${x - 34} 96l34-16 34 16-34 16z`} fill="#ff9b7d" />
            </g>
            <g className={`hito e${i}`}>
              <circle cx={x} cy="206" r="25" fill="#1fa383" />
              <path d={`M${x - 11} 206l8 9 15-18`} stroke="#fff" strokeWidth="5" fill="none" />
            </g>
          </g>
        ))}
      </>
    ),
  },
  {
    titulo: 'Funciona, o se arregla',
    texto:
      'Si el servicio falla o se queda a medias, mediamos con el proveedor y, si no tiene arreglo, buscamos sustituto.',
    fondo: '#187a8a',
    dibujo: (
      <>
        <rect x="48" y="44" width="304" height="196" rx="12" fill="#0b3f49" />
        <path d="M170 240h60l10 34h-80z" fill="#0b3f49" />
        <path d="M70 100h260M70 142h260M70 184h260" stroke="#15606c" strokeWidth="2" />
        <path className="pulso bien" pathLength={1} d="M70 142h34l12-38 18 72 14-34h22" />
        <path className="pulso fallo" pathLength={1} d="M170 142h58" />
        <path className="pulso bien despues-fallo" pathLength={1} d="M228 142h20l12-38 18 72 14-34h38" />
        <g className="ayuda-llega">
          <path d="M154 58h92q10 0 10 10v28q0 10-10 10h-34l-13 16-13-16h-32q-10 0-10-10V68q0-10 10-10z" fill="#fff" />
          <path d="M168 76h64M168 89h42" stroke="#0e4d58" strokeWidth="6" />
        </g>
      </>
    ),
  },
];
