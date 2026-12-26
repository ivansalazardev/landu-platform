'use client';

import { useEffect, useRef, useState } from 'react';
import { euros } from '@/lib/formato';

const MS = 700;

/** Importe que corre hasta su nuevo valor. Los lectores de pantalla solo reciben el final. */
export function Cifra({ valor }: { valor: number }) {
  const [visto, setVisto] = useState(valor);
  const ultimo = useRef(valor);

  useEffect(() => {
    const desde = ultimo.current;
    if (desde === valor || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ultimo.current = valor;
      setVisto(valor);
      return;
    }
    let id = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - inicio) / MS));
      ultimo.current = Math.round(desde + (valor - desde) * (1 - (1 - p) ** 3));
      setVisto(ultimo.current);
      if (p < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);

  return (
    <>
      <span aria-hidden="true">{euros(visto)}</span>
      <span className="solo-lector">{euros(valor)}</span>
    </>
  );
}
