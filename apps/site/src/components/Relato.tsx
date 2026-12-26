'use client';

import { useEffect, useRef, useState } from 'react';
import type { NombreForma } from '@/lib/hilos';
import { Hilos } from './Hilos';

const PASOS: { titulo: string; texto: string; forma: NombreForma }[] = [
  {
    titulo: 'Eliges',
    texto: 'Dos o tres opciones comparadas por lo mismo: coste a tres años, plazo y resultado comprometido.',
    forma: 'opciones',
  },
  {
    titulo: 'Firmas',
    texto: 'Un acuerdo con entregas, fechas y qué ocurre si algo no se cumple.',
    forma: 'trenza',
  },
  {
    titulo: 'Se construye',
    texto: 'Cada pago va ligado a una entrega que tú das por buena.',
    forma: 'entregas',
  },
  {
    titulo: 'Funciona, o se arregla',
    texto:
      'Si el servicio falla o se queda a medias, mediamos con el proveedor y, si no tiene arreglo, buscamos sustituto.',
    forma: 'anillo',
  },
];

/** Los hilos cambian de forma según el paso que se está leyendo. */
export function Relato() {
  const [paso, setPaso] = useState(0);
  const lista = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const pasos = [...lista.current!.children];
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setPaso(pasos.indexOf(e.target));
      },
      { rootMargin: '-55% 0px -40% 0px' },
    );
    pasos.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, []);

  return (
    <div className="relato">
      <div className="relato-escena">
        <Hilos forma={PASOS[paso]!.forma} />
      </div>
      <ol ref={lista}>
        {PASOS.map((p, i) => (
          <li key={p.titulo} className={i === paso ? 'activo' : undefined}>
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
