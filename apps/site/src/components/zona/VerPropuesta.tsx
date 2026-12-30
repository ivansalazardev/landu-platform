import { totalCent, type Propuesta } from '@landu/core';
import { dinero, fecha } from '@/lib/zona-textos';

export function VerPropuesta({ p }: { p: Propuesta }) {
  return (
    <div className="caso propuesta">
      <p className="con-saltos">{p.solucion}</p>
      {p.parecido ? (
        <div>
          <b>Un trabajo parecido</b>
          <p className="con-saltos">{p.parecido}</p>
        </div>
      ) : null}
      <ol className="partidas">
        {p.entregas.map((e, i) => (
          <li key={i}>
            <span className="fila">
              <b>{e.titulo}</b>
              <b>{dinero(e.importeCent)}</b>
            </span>
            <span>Para el {fecha(e.vence)}. Se da por buena si:</span>
            <ul>
              {e.criterios.map((c, j) => (
                <li key={j}>{c}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="fila total">
        <b>Total sin IVA</b>
        <b>
          {dinero(totalCent(p))}
          {p.cuotaMesCent ? ` y ${dinero(p.cuotaMesCent)} al mes` : ''}
        </b>
      </p>
      {p.condiciones ? (
        <div>
          <b>Condiciones</b>
          <p className="con-saltos">{p.condiciones}</p>
        </div>
      ) : null}
    </div>
  );
}
