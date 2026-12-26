'use client';

import { useState } from 'react';
import { euros } from '@/lib/formato';
import {
  abiertas,
  filtrar,
  IMPORTES,
  parte,
  plazo,
  PLAZOS,
  quedan,
  rutaFicha,
  SIN_FILTRO,
  TECNOLOGIAS,
  type Filtro,
} from '@/lib/licitaciones';

/** `ahora` llega del servidor para que el navegador pinte lo mismo que él. */
export function ListaLicitaciones({ ahora }: { ahora: string }) {
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const lista = abiertas(new Date(ahora));
  const visibles = filtrar(lista, filtro, ahora);
  const zonas = [...new Set(lista.map((l) => l.zona))].sort((a, b) => a.localeCompare(b, 'es'));
  const filtros: [keyof Filtro, string, (readonly [string, string])[]][] = [
    ['tecnologia', 'Tecnología', [['', 'Todas'], ...TECNOLOGIAS.map((t) => [t, t] as const)]],
    ['zona', 'Zona', [['', 'Todas'], ...zonas.map((z) => [z, z] as const)]],
    ['importe', 'Importe sin IVA', [...IMPORTES]],
    ['dias', 'Cierra', [...PLAZOS]],
  ];
  if (!lista.length)
    return <p className="consejo">Las de la última selección ya han cerrado. Estamos preparando la siguiente.</p>;
  return (
    <>
      <div className="filtros">
        {filtros.map(([clave, etiqueta, opciones]) => (
          <div className="campo" key={clave}>
            <label htmlFor={clave}>{etiqueta}</label>
            <select
              id={clave}
              value={filtro[clave]}
              onChange={(e) => setFiltro({ ...filtro, [clave]: e.target.value })}
            >
              {opciones.map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <p role="status" className="cuantas">
        {visibles.length === 1 ? '1 licitación abierta' : `${visibles.length} licitaciones abiertas`}
      </p>
      {visibles.length ? null : (
        <p className="consejo">
          Ninguna cumple todo eso.{' '}
          <button type="button" className="enlace" onClick={() => setFiltro(SIN_FILTRO)}>
            Ver todas
          </button>
        </p>
      )}
      <ul className="licitaciones">
        {visibles.map((l) => (
          <li key={l.ruta}>
            <div>
              <h3>
                <a href={rutaFicha(l)}>{l.titulo}</a>
              </h3>
              <p className="organismo">
                {l.organismo}. {l.zona}
              </p>
              <p>Puede encajar con {l.encaja}.</p>
            </div>
            <dl>
              <div className="queda">
                <dt>{quedan(l.cierra, ahora)}</dt>
                <dd aria-hidden="true">
                  <i style={{ width: `${parte(l.cierra, ahora)}%` }} />
                </dd>
              </div>
              <div>
                <dt>Importe sin IVA</dt>
                <dd>{euros(l.importe)}</dd>
              </div>
              <div>
                <dt>Duración</dt>
                <dd>{l.duracion}</dd>
              </div>
              <div>
                <dt>Ofertas hasta</dt>
                <dd>{plazo(l.cierra)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
