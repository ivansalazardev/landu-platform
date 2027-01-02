import type { InicioZona } from '@landu/contracts';
import { useState } from 'react';
import { recordar, seAcuerda } from '@/lib/recordar';
import type { ZonaApi } from '@/lib/zona-api';
import { PRIMER_PASO } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { Icono } from './Piezas';

const QUITADA = 'landu-guia-quitada';

/** Lo que falta para sacarle partido a Landu. Se va sola al terminarlo; se puede quitar antes. */
export function PrimerosPasos({ api, datos }: { api: ZonaApi; datos: InicioZona }) {
  const { yo, primerosPasos: pasos } = datos;
  const [quitada, setQuitada] = useState(() => seAcuerda(QUITADA, yo));
  if (!pasos.length || quitada) return null;
  const hechos = pasos.filter((p) => p.hecho).length;
  const siguiente = pasos.find((p) => !p.hecho)?.que;
  return (
    <section aria-label="Primeros pasos" className="primeros">
      <div className="fila">
        <h2>Primeros pasos</h2>
        <span>
          {hechos} de {pasos.length}
        </span>
        <span className="tramos" aria-hidden="true">
          {pasos.map((p, i) => (
            <i key={p.que} className={i < hechos ? 'hecho' : ''} />
          ))}
        </span>
        <button
          type="button"
          className="enlace"
          onClick={() => {
            setQuitada(true);
            recordar(QUITADA, yo);
            // Si no se guarda, vuelve a salir la próxima vez: no hay nada que arreglar ahora.
            void api.ajustar({ quitarGuia: true }).catch(() => undefined);
          }}
        >
          Quitar<span className="solo-lector"> los primeros pasos</span>
        </button>
      </div>
      <ol>
        {pasos.map(({ que, hecho }) => {
          const { titulo, porque, ruta, icono } = PRIMER_PASO[que];
          return (
            <li key={que} className={hecho ? 'hecho' : que === siguiente ? 'ahora' : undefined}>
              <Ir a={ruta}>
                <Icono de={hecho ? 'visto' : icono} />
                <b>
                  {titulo}
                  {hecho ? <span className="solo-lector"> (hecho)</span> : null}
                </b>
                <span>{porque}</span>
              </Ir>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
