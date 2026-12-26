'use client';

import { useEffect, useState } from 'react';
import type { NombreForma } from '@/lib/hilos';
import { RUTAS } from '@/lib/rutas';
import { Hilos } from './Hilos';

/** Retos de ejemplo y qué tipo de especialista piden. No son clientes ni proveedores reales. */
const RETOS: { reto: string; equipo: [string, string, string]; forma: NombreForma }[] = [
  {
    reto: 'Encontrar las cláusulas de riesgo en miles de contratos',
    equipo: ['Ingeniería de IA', 'Seguridad de los datos', 'Derecho mercantil'],
    forma: 'capas',
  },
  {
    reto: 'Prever la demanda con datos repartidos en diez sistemas',
    equipo: ['Ciencia de datos', 'Integración de sistemas', 'Planificación de compras'],
    forma: 'superficie',
  },
  {
    reto: 'Un asistente que atienda a clientes sin inventarse nada',
    equipo: ['Agentes de IA', 'Evaluación de modelos', 'Atención al cliente'],
    forma: 'nucleo',
  },
  {
    reto: 'Detectar un fallo antes de que pare el servicio',
    equipo: ['Aprendizaje automático', 'Infraestructura y nube', 'Operaciones'],
    forma: 'anillo',
  },
];
const ENREDADO_MS = 2300;
const TURNO_MS = 8500;

export function Portada() {
  const [activo, setActivo] = useState(0);
  const [resuelto, setResuelto] = useState(false);
  // Arranca en pausa: así quien pide menos movimiento nunca lo ve moverse solo.
  const [enMarcha, setEnMarcha] = useState(false);
  const { equipo, forma } = RETOS[activo]!;

  useEffect(() => setEnMarcha(!matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  useEffect(() => {
    const resolver = setTimeout(() => setResuelto(true), ENREDADO_MS);
    const pasar = enMarcha
      ? setTimeout(() => {
          setResuelto(false);
          setActivo((a) => (a + 1) % RETOS.length);
        }, TURNO_MS)
      : undefined;
    return () => {
      clearTimeout(resolver);
      clearTimeout(pasar);
    };
  }, [activo, enMarcha]);

  return (
    <section className="portada">
      <div className="ancho portada-principal">
        <div className="portada-texto">
          <h1>Los mejores especialistas en IA para tus problemas más complejos</h1>
          <p>
            Cuéntanos el reto. Te ayudamos a definirlo, te presentamos a dos o tres equipos capaces de resolverlo y
            seguimos contigo cuando ya está en marcha.
          </p>
          <div className="acciones">
            <a className="boton claro" href={RUTAS.calcular}>
              Contar mi reto
            </a>
            <a href={RUTAS.ejemplo}>Ver qué recibes</a>
          </div>
        </div>
        <div className="portada-escena">
          <Hilos forma={resuelto ? forma : 'nudo'} quieta={!enMarcha} />
          <ul className={resuelto ? 'equipo listo' : 'equipo'} aria-label="Especialistas que pide este reto">
            {equipo.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="ancho retos-ejemplo">
        <p id="retos-ejemplo">
          Retos de ejemplo y quién hace falta para resolverlos
          <button type="button" className="pausa" onClick={() => setEnMarcha((m) => !m)}>
            {enMarcha ? 'Pausar' : 'Animar'}
          </button>
        </p>
        <div role="group" aria-labelledby="retos-ejemplo">
          {RETOS.map((r, i) => (
            <button
              key={r.reto}
              type="button"
              aria-pressed={i === activo}
              onClick={() => {
                setEnMarcha(false);
                if (i === activo) return;
                setResuelto(false);
                setActivo(i);
              }}
            >
              {i === activo && enMarcha ? <i style={{ animationDuration: `${TURNO_MS}ms` }} /> : null}
              {r.reto}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
