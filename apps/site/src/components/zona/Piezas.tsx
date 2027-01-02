import type { CSSProperties, ReactNode } from 'react';
import { TOP, nota as textoNota, type Tono } from '@/lib/zona-textos';

const TRAZOS = {
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  carpeta: 'M3 6h7l2 2h9v11H3z',
  recibo: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  estrella: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z',
  brujula: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
  salir: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  visto: 'M5 12.5l4.5 4.5L19 7.5',
  reloj: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2',
  llama: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z',
  manos: 'M3 12l4-5 5 2 5-2 4 5-8 7zM12 9l-3 4',
  bocadillo: 'M4 5h16v11h-9l-4 4v-4H4z',
  corona: 'M4 8l4 4 4-7 4 7 4-4-2 11H6z',
  columnas: 'M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16',
  destello: 'M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9zM19 3v4M17 5h4',
  aspa: 'M6 6l12 12M18 6L6 18',
  bombilla: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z',
  persona: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7',
  lateral: 'M6 4h12a3 3 0 013 3v10a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3zM9.5 4v16',
  puntos: 'M5 12h.01M12 12h.01M19 12h.01',
  abrir: 'M8 10l4-4 4 4M8 14l4 4 4-4',
  bandeja: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5',
  edificio: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3',
  micro: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6',
  clip: 'M19 11l-7.5 7.5a4.5 4.5 0 01-6.4-6.4l8-8a3 3 0 014.3 4.3l-8 8a1.5 1.5 0 01-2.2-2.2L14.5 7',
  guardar: 'M7 4h10v16l-5-4-5 4z',
  sobre: 'M3 6h18v12H3zM3 7l9 7 9-7',
  candado: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
} as const;
export type NombreIcono = keyof typeof TRAZOS;
export function Icono({ de }: { de: NombreIcono }) {
  return (
    <svg className="trazo" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[de]} />
    </svg>
  );
}

export const Marca = ({ tono, children }: { tono: Tono; children: ReactNode }) => (
  <span className={`sello ${tono}`}>{children}</span>
);

/** Estrellas rellenas según la nota. El número va siempre al lado o en el texto oculto. */
export function Estrellas({ nota }: { nota: number }) {
  return (
    <span
      className="estrellas"
      style={{ '--lleno': `${(nota / 5) * 100}%` } as CSSProperties}
      role="img"
      aria-label={`${textoNota(nota)} de 5`}
    />
  );
}

/** Un prisma que se enciende según se avanza, con el avance alrededor. Sin `progreso`, ya es Top Landu. */
export function Emblema({ progreso, tamano = 132 }: { progreso: number | null; tamano?: number }) {
  const n = progreso === null ? 3 : Math.floor(progreso / 34);
  const vuelta = 2 * Math.PI * 54;
  const parte = progreso === null ? 1 : progreso / 100;
  return (
    <svg className={`emblema n${n}`} width={tamano} height={tamano} viewBox="0 0 120 120" aria-hidden="true">
      <circle className="fondo" cx="60" cy="60" r="54" />
      <circle
        className="avance"
        cx="60"
        cy="60"
        r="54"
        strokeDasharray={`${vuelta * parte} ${vuelta}`}
        transform="rotate(-90 60 60)"
      />
      <polygon className={n >= 1 ? 'cara on' : 'cara'} points="60,24 88,40 60,56 32,40" />
      <polygon className={n >= 2 ? 'cara on' : 'cara'} points="30,44 58,60 58,94 30,78" />
      <polygon className={n >= 3 ? 'cara on' : 'cara'} points="90,44 62,60 62,94 90,78" />
    </svg>
  );
}

export const MarcaTop = () => <span className="sello top">{TOP}</span>;

/** Nota de la otra parte, tal como la ven los demás. Quien no es Top Landu no lleva ninguna etiqueta. */
export function Fama({ de }: { de: { nota: number | null; valoraciones: number; top: boolean } }) {
  return (
    <p className="fama">
      {de.nota === null ? (
        <span>Todavía con pocas valoraciones</span>
      ) : (
        <>
          <b>{textoNota(de.nota)}</b> <Estrellas nota={de.nota} />
          <span>{de.valoraciones} valoraciones</span>
        </>
      )}
      {de.top ? <MarcaTop /> : null}
    </p>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="hueco">{children}</p>;
}
