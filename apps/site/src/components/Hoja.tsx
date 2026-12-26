import type { ProblemaPlanta, RequisitoReto } from '@landu/core';
import { REQUISITOS_RETO } from '@landu/core';
import type { ReactNode } from 'react';
import { euros } from '@/lib/formato';
import { PROBLEMAS, TEXTO_REQUISITO } from '@/lib/problemas';

interface Props {
  titulo: string;
  problema: ProblemaPlanta;
  descripcion: string;
  valores: Record<string, string>;
  coste: number | null;
  /** Sustituyen a los textos habituales del problema cuando alguien los ha revisado. */
  soluciones?: string[];
  preguntas?: string[];
  comentario?: string;
  pendientes?: RequisitoReto[];
  /** En la portada solo se enseña la parte de arriba. */
  resumida?: boolean;
  children?: ReactNode;
}

function Lista({ titulo, textos }: { titulo: string; textos: string[] }) {
  if (textos.length === 0) return null;
  return (
    <>
      <h3>{titulo}</h3>
      <ul>
        {textos.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </>
  );
}

export function Hoja({
  titulo,
  problema,
  descripcion,
  valores,
  coste,
  soluciones = PROBLEMAS[problema].soluciones,
  preguntas = PROBLEMAS[problema].preguntas,
  comentario,
  pendientes,
  resumida,
  children,
}: Props) {
  const p = PROBLEMAS[problema];
  return (
    <article className="hoja" aria-label={titulo}>
      <header>
        <span>{titulo}</span>
        <span>{p.nombre}</span>
      </header>
      <p className={descripcion ? 'hoja-problema' : 'hoja-problema vacio'}>
        {descripcion || 'Aquí aparecerá tu problema, con tus palabras.'}
      </p>
      <div className="hoja-coste" aria-live={resumida ? undefined : 'polite'}>
        <span>Lo que cuesta hoy</span>
        <strong className={coste === null ? 'vacio' : undefined}>
          {coste === null ? 'Faltan cifras' : euros(coste)}
          {coste === null ? null : <small> al año</small>}
        </strong>
      </div>
      <dl>
        {p.campos.map((c) => (
          <div key={c.clave}>
            <dt>{c.etiqueta}</dt>
            <dd>{valores[c.clave]?.trim() ? `${valores[c.clave]} ${c.unidad}` : '—'}</dd>
          </div>
        ))}
      </dl>
      <p className="hoja-nota">
        {p.calculo}. Es lo que cuesta el problema, no lo que ahorraría una solución.
      </p>
      {resumida ? null : (
        <>
          {comentario ? (
            <>
              <h3>Lo que vemos</h3>
              <p className="hoja-comentario">{comentario}</p>
            </>
          ) : null}
          <Lista titulo="Qué tipo de solución suele encajar" textos={soluciones} />
          <Lista titulo="Qué preguntar a cualquier proveedor" textos={preguntas} />
        </>
      )}
      {children}
      {pendientes ? (
        <>
          <h3>Para pedir ofertas</h3>
          <ul className="requisitos">
            {REQUISITOS_RETO.map((r) => {
              const falta = pendientes.includes(r);
              return (
                <li key={r} className={falta ? 'falta' : 'listo'}>
                  {TEXTO_REQUISITO[r]}
                  <span>{falta ? 'falta' : 'listo'}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </article>
  );
}
