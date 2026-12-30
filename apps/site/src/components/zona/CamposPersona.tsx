import { PREGUNTAS_PRUEBA, type PedidoPersona } from '@landu/core';
import { useState } from 'react';

export const PERSONA_NUEVA: PedidoPersona = {
  habilidades: [],
  dedicacion: '',
  caso: '',
  preguntas: [...PREGUNTAS_PRUEBA],
};
const separar = (t: string, por: RegExp) =>
  t
    .split(por)
    .map((x) => x.trim())
    .filter(Boolean);

/** A quién se busca y qué se le pregunta. Lo usan el cliente al pedirlo y Landu al preparar la ficha. */
export function CamposPersona({
  id,
  p,
  cambiar,
}: {
  id: string;
  p: PedidoPersona;
  cambiar: (p: PedidoPersona) => void;
}) {
  // Tal como se escribe: si se rehiciera a partir de la lista, no dejaría teclear una coma.
  const [sabe, setSabe] = useState(p.habilidades.join(', '));
  const [preguntas, setPreguntas] = useState(p.preguntas.join('\n'));
  return (
    <>
      <div className="campo">
        <label htmlFor={`${id}sabe`}>Qué tiene que saber hacer, separado por comas</label>
        <input
          id={`${id}sabe`}
          required
          maxLength={700}
          value={sabe}
          onChange={(e) => {
            setSabe(e.target.value);
            cambiar({ ...p, habilidades: separar(e.target.value, /,/) });
          }}
        />
      </div>
      <div className="campo">
        <label htmlFor={`${id}dedicacion`}>
          Cuánto tiempo hace falta, por ejemplo dos días a la semana hasta junio
        </label>
        <input
          id={`${id}dedicacion`}
          maxLength={160}
          value={p.dedicacion}
          onChange={(e) => cambiar({ ...p, dedicacion: e.target.value })}
        />
      </div>
      <fieldset className="prueba">
        <legend>La prueba</legend>
        <p>
          La contesta cada candidato antes de presentarse. Que quepa en menos de una hora: es para ver cómo piensa, no
          para que os haga el trabajo gratis.
        </p>
        <div className="campo">
          <label htmlFor={`${id}caso`}>Un caso concreto para resolver (si queréis)</label>
          <textarea
            id={`${id}caso`}
            rows={4}
            maxLength={3000}
            value={p.caso}
            onChange={(e) => cambiar({ ...p, caso: e.target.value })}
          />
        </div>
        <div className="campo">
          <label htmlFor={`${id}preguntas`}>Preguntas, una por línea y seis como mucho</label>
          <textarea
            id={`${id}preguntas`}
            rows={5}
            required
            maxLength={1800}
            value={preguntas}
            onChange={(e) => {
              setPreguntas(e.target.value);
              cambiar({ ...p, preguntas: separar(e.target.value, /\n/) });
            }}
          />
        </div>
      </fieldset>
    </>
  );
}
