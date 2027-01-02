'use client';

import { useEffect, useRef } from 'react';
import { RUTAS } from '@/lib/rutas';

export function Portada() {
  const video = useRef<HTMLVideoElement>(null);

  // Sin `autoPlay`: quien pide menos movimiento ve la imagen fija.
  useEffect(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.current!.play().catch(() => {});
  }, []);

  return (
    <section className="portada">
      <video
        ref={video}
        src="/portada.mp4"
        poster="/portada.jpg"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="ancho">
        <h1>Los mejores especialistas en IA, software y datos para tus retos más complejos</h1>
        <p>
          Landu te presenta a dos o tres proveedores tecnológicos, también de ciberseguridad, sensores o lo que haga
          falta. Tú eliges y seguimos contigo cuando ya está en marcha.
        </p>
        <div className="acciones">
          <a className="boton claro" href={RUTAS.calcular}>
            Contar mi reto
          </a>
          <a href={RUTAS.ejemplo}>Ver qué recibes</a>
        </div>
      </div>
    </section>
  );
}
