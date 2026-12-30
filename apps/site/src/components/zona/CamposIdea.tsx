import { TOPES_IDEA } from '@landu/contracts';
import type { TextoIdea } from '@landu/core';

const CAMPOS: [keyof TextoIdea, string, number][] = [
  ['titulo', 'El problema, en una línea', 1],
  ['descripcion', 'Qué pasa, cada cuánto y qué esperáis conseguir', 5],
  ['alcance', 'Lo que conviene saber: herramientas, volúmenes, límites (si lo sabes)', 3],
];
/** Los tres textos de una idea. Son los mismos que verán los proveedores si llega a publicarse. */
export function CamposIdea({ id, t, cambiar }: { id: string; t: TextoIdea; cambiar: (t: TextoIdea) => void }) {
  return CAMPOS.map(([k, etiqueta, filas]) => {
    const props = {
      id: `${id}-${k}`,
      required: k !== 'alcance',
      minLength: k === 'titulo' ? 3 : k === 'descripcion' ? 20 : undefined,
      maxLength: TOPES_IDEA[k],
      value: t[k],
      onChange: (e: { target: { value: string } }) => cambiar({ ...t, [k]: e.target.value }),
    };
    return (
      <div className="campo" key={k}>
        <label htmlFor={props.id}>{etiqueta}</label>
        {filas > 1 ? <textarea rows={filas} {...props} /> : <input {...props} />}
      </div>
    );
  });
}
