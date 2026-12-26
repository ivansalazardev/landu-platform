'use client';

import { useState } from 'react';
import { EJEMPLOS } from './Demos';

export function Soluciones() {
  const [activo, setActivo] = useState(0);
  const { reto, equipo, demo } = EJEMPLOS[activo]!;
  return (
    <section className="ancho bloque soluciones">
      <div>
        <h2>Del reto a algo que funciona</h2>
        <p className="entrada">Cuatro ejemplos con datos inventados. Elige uno y mira quién haría falta.</p>
        <div className="retos-ejemplo" role="group" aria-label="Retos de ejemplo">
          {EJEMPLOS.map((e, i) => (
            <button key={e.reto} type="button" aria-pressed={i === activo} onClick={() => setActivo(i)}>
              {e.reto}
            </button>
          ))}
        </div>
      </div>
      <div className="solucion" key={activo} role="region" aria-label={reto}>
        {demo}
        <h3>Quién haría falta</h3>
        <ul>
          {equipo.map(([perfil, aporta], i) => (
            <li key={perfil} style={{ animationDelay: `${0.4 + i * 0.25}s` }}>
              <b>{perfil}</b>
              {aporta}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
