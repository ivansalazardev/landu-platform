import type { Candidato } from '@landu/core';
import { useEffect, useState } from 'react';

export interface PreguntaPrueba {
  pregunta: string;
  ia: boolean;
}

const CLAVE = 'landu-prueba-';
/** Al salir: en un ordenador compartido no las lee el siguiente. */
export function olvidarPruebas(): void {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith(CLAVE)) sessionStorage.removeItem(k);
  } catch {
    // Sin acceso no había nada guardado.
  }
}
const leer = (clave: string): Record<string, string> => {
  try {
    return JSON.parse(sessionStorage.getItem(clave) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
};

/** Las respuestas a la prueba. Se guardan en la pestaña: recargar no borra media hora de trabajo. */
export function useRespuestas(quien: string, retoId: string, preguntas: PreguntaPrueba[], antes: Candidato | null) {
  const clave = `${CLAVE}${quien}-${retoId}`;
  const [r, setR] = useState<Record<string, string>>({});
  useEffect(() => setR(leer(clave)), [clave]);
  return {
    respuestas: preguntas.map(
      ({ pregunta }) => r[pregunta] ?? antes?.respuestas.find((x) => x.pregunta === pregunta)?.respuesta ?? '',
    ),
    responder(pregunta: string, texto: string) {
      const nuevas = { ...r, [pregunta]: texto };
      setR(nuevas);
      try {
        sessionStorage.setItem(clave, JSON.stringify(nuevas));
      } catch {
        // Sin sitio donde guardarlas, siguen en la página.
      }
    },
    olvidar() {
      try {
        sessionStorage.removeItem(clave);
      } catch {
        // No había nada guardado.
      }
    },
  };
}

export function Prueba({
  caso,
  preguntas,
  respuestas,
  responder,
  conIA,
  ocupado,
  seguir,
  cancelar,
}: {
  caso: string;
  preguntas: PreguntaPrueba[];
  respuestas: string[];
  responder: (pregunta: string, texto: string) => void;
  /** Al seguir, la IA todavía puede preguntar más. */
  conIA: boolean;
  ocupado: boolean;
  seguir: () => void;
  cancelar: () => void;
}) {
  const [falta, setFalta] = useState(false);
  return (
    <form
      className="caso"
      aria-label="La prueba"
      onSubmit={(e) => {
        e.preventDefault();
        const vacia = respuestas.findIndex((r) => !r.trim());
        setFalta(vacia >= 0);
        if (vacia >= 0) document.getElementById(`prueba-${vacia}`)?.focus();
        else seguir();
      }}
    >
      <p>
        Cuenta cómo lo harías tú. Mejor corto y concreto que largo. Se puede contestar en menos de una hora: no hace
        falta que entregues nada terminado.
      </p>
      {caso ? (
        <div>
          <b>El caso</b>
          <p className="con-saltos">{caso}</p>
        </div>
      ) : null}
      {preguntas.map(({ pregunta, ia }, i) => (
        <div className="campo" key={pregunta}>
          <label htmlFor={`prueba-${i}`}>{pregunta}</label>
          <textarea
            id={`prueba-${i}`}
            rows={ia ? 3 : 4}
            required
            maxLength={3000}
            value={respuestas[i]}
            aria-describedby={ia ? `prueba-${i}-ia` : undefined}
            onChange={(e) => responder(pregunta, e.target.value)}
          />
          {ia ? (
            <p className="nota-pie" id={`prueba-${i}-ia`}>
              Te lo pregunta la IA por lo que has contestado.
            </p>
          ) : null}
        </div>
      ))}
      {conIA ? (
        <p className="nota-pie">
          Al seguir, una IA lee tus respuestas y puede hacerte hasta tres preguntas más. No puntúa ni descarta a nadie:
          eso lo hacen Landu y el cliente.
        </p>
      ) : null}
      {falta ? (
        <p className="error" role="alert">
          Falta contestar alguna pregunta.
        </p>
      ) : null}
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          {ocupado ? 'Leyendo tus respuestas…' : 'Seguir'}
        </button>
        <button type="button" className="boton suave" onClick={cancelar}>
          Dejarlo para luego
        </button>
      </div>
    </form>
  );
}
