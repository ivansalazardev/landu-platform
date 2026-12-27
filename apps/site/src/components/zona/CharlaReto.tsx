import type { Autor, RetoZona } from '@landu/core';
import { fechaHora } from '@/lib/zona-textos';
import { EnviarTexto } from './EnviarTexto';

/** Un hilo del reto. Entre cliente y proveedor, cada mensaje lo lee antes Landu. */
export function CharlaReto({
  r,
  hilo,
  parte,
  etiqueta,
  cerrado = r.estado === 'cerrado' || r.estado === 'elegido',
  enviar,
  ocupado,
}: {
  r: RetoZona;
  hilo: string | null;
  parte: Autor;
  etiqueta: string;
  cerrado?: boolean;
  enviar: (texto: string) => Promise<boolean>;
  ocupado: boolean;
}) {
  const mensajes = r.mensajes.filter((m) => m.candidaturaId === hilo);
  return (
    <>
      {mensajes.length ? (
        <ol className="charla">
          {mensajes.map((m) => (
            <li key={m.id} className={m.de === parte ? 'mio' : m.de}>
              <span>
                {m.persona}. {fechaHora(m.at)}
                {m.paso === 'pendiente' ? '. Landu lo lee antes de pasarlo' : ''}
                {m.paso === 'retenido'
                  ? parte === 'cliente'
                    ? '. No lo hemos pasado: escríbelo sin datos que digan quién eres'
                    : '. No lo hemos pasado al cliente'
                  : ''}
              </span>
              <p>{m.texto}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {cerrado ? null : <EnviarTexto etiqueta={etiqueta} boton="Enviar" suave ocupado={ocupado} enviar={enviar} />}
    </>
  );
}
