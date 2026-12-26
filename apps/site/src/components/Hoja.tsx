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
  pendientes?: RequisitoReto[];
  /** En la portada solo se enseña la parte de arriba. */
  resumida?: boolean;
  children?: ReactNode;
}

export function Hoja({
  titulo,
  problema,
  descripcion,
  valores,
  coste,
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
          <h3>Qué tipo de solución suele encajar</h3>
          <ul>
            {p.soluciones.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <h3>Qué preguntar a cualquier proveedor</h3>
          <ul>
            {p.preguntas.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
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
