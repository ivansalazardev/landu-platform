import type { TextoIdea } from '@landu/core';
import { useId, useState } from 'react';
import type { BorradorGuardado } from '@/lib/asistente';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { faltaEnIdea } from '@/lib/zona-textos';
import { CamposIdea } from './CamposIdea';

/** El reto que ha escrito el asistente. La persona lo corrige aquí mismo y decide adónde va. */
export function BorradorReto({
  b,
  api,
  manda,
  adjuntos,
  noAdjuntar,
  perdidos,
  escribir,
  alEnviar,
  descartar,
}: {
  b: Extract<BorradorGuardado, { tipo: 'reto' }>;
  api: ZonaApi;
  manda: boolean;
  /** Se guardan con la idea nueva. */
  adjuntos: File[];
  noAdjuntar: (f: File) => void;
  /** Los que había se han ido al recargar la página. */
  perdidos: boolean;
  escribir: (t: TextoIdea) => void;
  /** `abrir`: la idea que hay que enseñar para seguir decidiendo. */
  alEnviar: (hecho: string, abrir?: string) => void;
  descartar: () => void;
}) {
  const id = useId();
  const [enviando, setEnviando] = useState('');
  const [fallo, setFallo] = useState('');
  if (b.enviado)
    return (
      <p className="borrador-asistente hecho" role="status">
        {b.hecho}
      </p>
    );
  const texto: TextoIdea = { titulo: b.titulo, descripcion: b.descripcion, alcance: b.alcance };
  const enviar = async (aceptar: boolean) => {
    const falta = faltaEnIdea(texto);
    if (falta) return setFallo(falta);
    setEnviando('Guardando…');
    setFallo('');
    try {
      if (b.idea) await api.actuarIdea(b.idea.id, b.idea.version, { tipo: 'mejorar', ...texto });
      const nueva = b.idea ? null : await api.crearIdea({ ...texto, envioId: b.id, origen: 'asistente', aceptar });
      const sinSubir: string[] = [];
      for (const f of nueva ? adjuntos : []) {
        setEnviando(`Adjuntando ${f.name}`);
        await api.adjuntar(nueva!.id, f, () => undefined).catch(() => sinSubir.push(f.name));
      }
      const hecho = b.idea
        ? 'Cambios guardados.'
        : aceptar
          ? sinSubir.length
            ? 'Guardado. Ábrelo en Ideas para elegir cómo se resuelve.'
            : 'Guardado. Elige en la pantalla cómo se resuelve.'
          : manda
            ? 'Guardado en Ideas. Ahí puedes seguir desarrollándolo.'
            : 'Propuesta. Un responsable de tu empresa la revisa y te avisamos.';
      const faltan = sinSubir.length ? ` No se ha podido adjuntar ${sinSubir.join(', ')}: añádelo desde la idea.` : '';
      // En el móvil, abrir la idea esconde este panel: se queda aquí si hay algo que contar.
      alEnviar(hecho + faltan, aceptar && !sinSubir.length ? nueva?.id : undefined);
    } catch (x) {
      setEnviando('');
      setFallo((x instanceof ErrorZona && x.message) || 'No se ha podido enviar. Prueba otra vez en un momento.');
    }
  };
  return (
    <form
      className="borrador-asistente"
      aria-label={b.idea ? 'La idea, mejorada' : 'Un reto nuevo'}
      onSubmit={(e) => {
        e.preventDefault();
        const boton = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        void enviar(boton?.value === 'aceptar');
      }}
    >
      <CamposIdea id={id} t={texto} cambiar={escribir} />
      {b.preguntas.length ? (
        <div>
          <b>Si lo sabes, ayudaría añadir:</b>
          <ul>
            {b.preguntas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {adjuntos.length ? (
        <div>
          <p>Se adjuntará al guardarlo:</p>
          <ul className="adjuntos">
            {adjuntos.map((f, n) => (
              <li key={n}>
                <span>{f.name}</span>
                <button type="button" className="enlace" onClick={() => noAdjuntar(f)} disabled={enviando !== ''}>
                  Quitar<span className="solo-lector"> {f.name} de este reto</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {perdidos ? (
        <p>Al recargar la página se han soltado los archivos. Añádelos en la idea cuando la guardes.</p>
      ) : null}
      {enviando ? (
        <p role="status" className="solo-lector">
          {enviando}
        </p>
      ) : null}
      {fallo ? (
        <p className="error" role="alert">
          {fallo}
        </p>
      ) : null}
      <div className="botones">
        <button type="submit" value={manda && !b.idea ? 'aceptar' : ''} className="boton" disabled={enviando !== ''}>
          {b.idea ? 'Guardar los cambios' : manda ? 'Elegir cómo se resuelve' : 'Proponer a mi empresa'}
        </button>
        {manda && !b.idea ? (
          <button type="submit" value="" className="boton suave" disabled={enviando !== ''}>
            Guardar en Ideas
          </button>
        ) : null}
        <button type="button" className="enlace" onClick={descartar} disabled={enviando !== ''}>
          Descartar
        </button>
      </div>
    </form>
  );
}
