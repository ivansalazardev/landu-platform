'use client';

import type { ResumenLicitacion } from '@landu/core';
import { useState } from 'react';
import { euros } from '@/lib/formato';
import {
  filtrar,
  IMPORTES,
  parte,
  plazo,
  PLAZOS,
  punto,
  quedan,
  rutaFicha,
  SIN_FILTRO,
  type Filtro,
} from '@/lib/licitaciones';

const DE_UNA_VEZ = 20;
const opciones = (valores: string[]) =>
  [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'es')).map((v) => [v, v] as const);

/** `ahora` llega del servidor para que el navegador pinte lo mismo que él. */
export function BuscarLicitaciones({ lista, ahora }: { lista: ResumenLicitacion[]; ahora: string }) {
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [cuantas, setCuantas] = useState(DE_UNA_VEZ);
  const cambiar = (f: Filtro) => {
    setFiltro(f);
    setCuantas(DE_UNA_VEZ);
  };
  const halladas = filtrar(lista, filtro, ahora);
  const filtros: [Exclude<keyof Filtro, 'texto'>, string, (readonly [string, string])[]][] = [
    ['tecnologia', 'Tecnología', [['', 'Todas'], ...opciones(lista.map((l) => l.tecnologia))]],
    ['zona', 'Zona', [['', 'Todas'], ...opciones(lista.map((l) => l.zona))]],
    ['importe', 'Importe sin IVA', [...IMPORTES]],
    ['dias', 'Cierra', [...PLAZOS]],
  ];
  if (!lista.length) return <p className="consejo">Ahora mismo no hay ninguna abierta. Vuelve a mirar en unos días.</p>;
  return (
    <>
      <div className="campo buscar">
        <label htmlFor="texto">Buscar</label>
        <input
          id="texto"
          type="search"
          maxLength={80}
          placeholder="Por ejemplo, ERP o Ayuntamiento de Vigo"
          value={filtro.texto}
          onChange={(e) => cambiar({ ...filtro, texto: e.target.value })}
        />
      </div>
      <div className="filtros">
        {filtros.map(([clave, etiqueta, valores]) => (
          <div className="campo" key={clave}>
            <label htmlFor={clave}>{etiqueta}</label>
            <select id={clave} value={filtro[clave]} onChange={(e) => cambiar({ ...filtro, [clave]: e.target.value })}>
              {valores.map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <p role="status" className="cuantas">
        {halladas.length === 1 ? '1 licitación' : `${halladas.length} licitaciones`}
      </p>
      {halladas.length ? null : (
        <p className="consejo">
          Ninguna cumple todo eso.{' '}
          <button type="button" className="enlace" onClick={() => cambiar(SIN_FILTRO)}>
            Ver todas
          </button>
        </p>
      )}
      <ul className="licitaciones">
        {halladas.slice(0, cuantas).map((l) => (
          <li key={l.ruta}>
            <div>
              <h3>
                {/* Las que solo llevan datos oficiales no se abren a buscadores. */}
                <a href={rutaFicha(l)} rel={l.encaja ? undefined : 'nofollow'}>
                  {l.titulo}
                </a>
              </h3>
              <p className="organismo">
                {punto(l.organismo)} {l.zona}
              </p>
              <p>{l.encaja ? `Explicada por Landu. Puede encajar con ${l.encaja}.` : l.tecnologia}</p>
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
                <dd>{l.importe === null ? 'Sin indicar' : euros(l.importe)}</dd>
              </div>
              <div>
                <dt>Ofertas hasta</dt>
                <dd>{plazo(l.cierra)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      {halladas.length > cuantas ? (
        <button type="button" className="boton suave" onClick={() => setCuantas(cuantas + DE_UNA_VEZ)}>
          Ver {Math.min(DE_UNA_VEZ, halladas.length - cuantas)} más
        </button>
      ) : null}
    </>
  );
}
