import { afinidad, type Candidato, type RetoZona } from '@landu/core';
import { cuantos } from '@/lib/zona-textos';

/** Lo que ha resuelto y lo que ha contestado. Primero los casos que se parecen al reto. */
export function VerCandidato({ c, r }: { c: Candidato; r: RetoZona }) {
  const parecidos = afinidad(r, c).casos;
  const casos = [...parecidos, ...c.casos.filter((x) => !parecidos.includes(x))];
  return (
    <div className="caso candidato">
      <p>
        <b>{cuantos(c.anos, 'año de experiencia', 'años de experiencia')}.</b>{' '}
        {c.habilidades.length ? `Sabe hacer: ${c.habilidades.join(', ')}.` : ''}
      </p>
      {casos.length ? (
        <div>
          <b>Lo que cuenta que ha resuelto</b>
          <ul>
            {casos.map((x, i) => (
              <li key={i}>
                <b>{x.problema}</b> {parecidos.includes(x) ? <span>(se parece a este reto)</span> : null}
                <p className="con-saltos">{x.solucion}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div>
        <b>La prueba</b>
        <dl>
          {c.respuestas.map((x) => (
            <div key={x.pregunta}>
              <dt>
                {x.pregunta} {x.ia ? <span>(pregunta de la IA)</span> : null}
              </dt>
              <dd className="con-saltos">{x.respuesta}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
