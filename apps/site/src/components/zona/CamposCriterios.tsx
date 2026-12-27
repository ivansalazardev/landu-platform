import { PROVINCIAS } from '@landu/contracts';
import type { Criterios } from '@landu/core';
import { useId } from 'react';
import { CRITERIOS } from '@/lib/zona-textos';
import { Opciones } from './Opciones';

const QUIEN = [
  ['todos', 'Todos los que cumplan esto'],
  ['elegidos', 'Solo los que se elijan'],
] as const;

/** A quién le llega el reto. Lo usan el cliente al pedirlo y Landu al preparar la ficha. */
export function CamposCriterios({
  c,
  persona = false,
  cambiar,
  paraTodos,
  cambiarParaTodos,
}: {
  c: Criterios;
  /** Si se busca a una persona: siempre es un freelance y no se contrata una aplicación. */
  persona?: boolean;
  cambiar: (c: Criterios) => void;
  paraTodos: boolean;
  cambiarParaTodos: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="a-quien">
      {persona ? null : (
        <Opciones
          titulo="Qué esperáis contratar"
          opciones={CRITERIOS.solucion}
          valor={c.solucion}
          cambiar={(solucion) => cambiar({ ...c, solucion })}
        />
      )}
      <Opciones
        titulo="De dónde tiene que ser"
        opciones={CRITERIOS.ambito}
        valor={c.ambito}
        cambiar={(ambito) => cambiar({ ...c, ambito })}
      />
      {c.ambito === 'zona' ? (
        <div className="campo provincias">
          <label htmlFor={id}>Provincias desde las que puede venir</label>
          {c.provincias.length ? (
            <ul>
              {c.provincias.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => cambiar({ ...c, provincias: c.provincias.filter((x) => x !== p) })}
                  >
                    {p}
                    <span aria-hidden="true"> ×</span>
                    <span className="solo-lector">: quitar</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <select
            id={id}
            value=""
            required={!c.provincias.length}
            onChange={(e) => e.target.value && cambiar({ ...c, provincias: [...c.provincias, e.target.value] })}
          >
            <option value="">{c.provincias.length ? 'Añadir otra' : 'Elige al menos una'}</option>
            {PROVINCIAS.filter((p) => !c.provincias.includes(p)).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      ) : null}
      <Opciones
        titulo="Cómo se trabaja"
        opciones={CRITERIOS.trabajo}
        valor={c.trabajo}
        cambiar={(trabajo) => cambiar({ ...c, trabajo })}
      />
      {persona ? null : (
        <Opciones
          titulo="Empresa o freelance"
          opciones={CRITERIOS.tipo}
          valor={c.tipo}
          cambiar={(tipo) => cambiar({ ...c, tipo })}
        />
      )}
      <Opciones
        titulo="Experiencia"
        opciones={CRITERIOS.experiencia}
        valor={c.experiencia}
        cambiar={(experiencia) => cambiar({ ...c, experiencia })}
      />
      <Opciones
        titulo="Cuándo hace falta empezar"
        opciones={CRITERIOS.inicio}
        valor={c.inicio}
        cambiar={(inicio) => cambiar({ ...c, inicio })}
      />
      <Opciones
        titulo="Quién puede presentarse"
        opciones={QUIEN}
        valor={paraTodos ? 'todos' : 'elegidos'}
        cambiar={(v) => cambiarParaTodos(v === 'todos')}
      />
    </div>
  );
}
