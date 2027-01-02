'use client';

import { useState } from 'react';
import { EJEMPLOS } from './Demos';

export function Soluciones() {
  const [activo, setActivo] = useState(0);
  return (
    <section className="ancho bloque soluciones">
      <div>
        <h2>Dinos qué te frena y te enseñamos qué se construye</h2>
        <p className="entrada">Cuatro ejemplos inventados. Elige el que más se parezca a lo tuyo.</p>
        <div className="retos-ejemplo" role="group" aria-label="Retos de ejemplo">
          {EJEMPLOS.map((e, i) => (
            <button key={e.reto} type="button" aria-pressed={i === activo} onClick={() => setActivo(i)}>
              {e.reto}
            </button>
          ))}
        </div>
      </div>
      {/* Las cuatro van en el HTML: quien no ejecuta JavaScript, como muchos rastreadores, también las lee. */}
      <div aria-live="polite">
        {EJEMPLOS.map(({ solucion, recibes, equipo, demo }, i) => (
          <div key={solucion} className="solucion" hidden={i !== activo}>
            <h3>{solucion}</h3>
            {demo}
            <div className="detalle">
              <div>
                <h4>Qué recibes</h4>
                <ul>
                  {recibes.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>Quién haría falta</h4>
                <dl>
                  {equipo.map(([perfil, aporta]) => (
                    <div key={perfil}>
                      <dt>{perfil}</dt>
                      <dd>{aporta}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
