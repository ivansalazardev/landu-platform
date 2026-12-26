import type { RevisionReto } from '@landu/contracts';
import { calcularCosteAnual, requisitosPendientes, type ProblemaPlanta } from '@landu/core';
import { cifrasComoTexto } from '@/lib/revision';
import { Hoja } from './Hoja';

const dia = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

/** La hoja tal como la verá el cliente. La usan el panel y la página con enlace privado. */
export function HojaRevisada({
  empresa,
  problema,
  revision,
}: {
  empresa: string;
  problema: ProblemaPlanta;
  revision: RevisionReto;
}) {
  const coste = calcularCosteAnual(problema, revision.cifras);
  return (
    <Hoja
      titulo={empresa}
      problema={problema}
      descripcion={revision.descripcion}
      valores={cifrasComoTexto(problema, revision.cifras)}
      coste={coste}
      soluciones={revision.soluciones}
      preguntas={revision.preguntas}
      comentario={revision.comentario}
      pendientes={requisitosPendientes({ ...revision, costeAnualEur: coste })}
    >
      {revision.ayudas.length > 0 ? (
        <>
          <h3>Ayudas que podrían encajar</h3>
          <ul>
            {revision.ayudas.map((a, i) => (
              <li key={i}>
                {a.enlace ? <a href={a.enlace}>{a.nombre}</a> : <b>{a.nombre}</b>}
                {a.nota ? `: ${a.nota}` : null} <small>Comprobado el {dia(a.comprobada)}.</small>
              </li>
            ))}
          </ul>
          <p className="hoja-nota">
            Conviene no firmar con ningún proveedor hasta saber si la ayuda exige solicitarla antes.
          </p>
        </>
      ) : null}
    </Hoja>
  );
}
