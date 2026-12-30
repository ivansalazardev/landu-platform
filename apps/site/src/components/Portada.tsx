'use client';

import { useEffect, useRef, useState } from 'react';
import { RUTAS } from '@/lib/rutas';

export function Portada() {
  const video = useRef<HTMLVideoElement>(null);
  const [enMarcha, setEnMarcha] = useState(false);

  // Sin `autoPlay`: quien pide menos movimiento ve la imagen fija y puede darle a reproducir.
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
        onPlay={() => setEnMarcha(true)}
        onPause={() => setEnMarcha(false)}
      />
      <div className="ancho">
        <h1>Los mejores especialistas para tus retos más complejos</h1>
        <p>
          En inteligencia artificial, datos, software, ciberseguridad o lo que haga falta. Te presentamos a dos o tres
          equipos, eliges y seguimos contigo cuando ya está en marcha.
        </p>
        <div className="acciones">
          <a className="boton claro" href={RUTAS.calcular}>
            Contar mi reto
          </a>
          <a href={RUTAS.ejemplo}>Ver qué recibes</a>
        </div>
        <button
          type="button"
          className="pausa"
          onClick={() => (enMarcha ? video.current!.pause() : void video.current!.play())}
        >
          {enMarcha ? 'Pausar vídeo' : 'Reproducir vídeo'}
        </button>
      </div>
    </section>
  );
}
