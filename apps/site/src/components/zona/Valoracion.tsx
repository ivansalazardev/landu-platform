import { cancelado, CRITERIOS, firmado, terminado, type Valoracion as Nota } from '@landu/core';
import { useState } from 'react';
import { CRITERIO, fecha } from '@/lib/zona-textos';
import { Estrellas, Vacio } from './Piezas';
import type { PropsPestana } from './contexto';

const PALABRA = ['', 'Muy mal', 'Mal', 'Normal', 'Bien', 'Muy bien'];

export function Valoracion({ z, parte, hacer, ocupado }: PropsPestana) {
  const p = z.proyecto;
  const [puntos, setPuntos] = useState<Record<string, number>>({});
  const [repetiria, setRepetiria] = useState<boolean | null>(null);
  const [comentario, setComentario] = useState('');
  const otra = parte === 'cliente' ? 'proveedor' : 'cliente';
  const mia = p.valoraciones[parte];
  const suya = p.valoraciones[otra];
  const puede = z.tareas.some((t) => t.que === 'valorar' && t.para === parte);

  if (!mia && !puede)
    return (
      <>
        <Vacio>
          {z.valoracionesVisibles
            ? 'El plazo para valorar este proyecto ha terminado.'
            : cancelado(p) && !firmado(p)
              ? 'No hay nada que valorar: el proyecto no llegó a empezar.'
              : terminado(p) || cancelado(p)
                ? 'Podréis valoraros cuando no quede ninguna incidencia abierta.'
                : 'Al terminar el proyecto podréis valoraros. Ninguno ve la nota del otro hasta que habéis enviado las dos.'}
        </Vacio>
        {suya ? <Tarjeta titulo={`Lo que dice ${p[otra].nombre}`} n={suya} /> : null}
      </>
    );
  if (mia)
    return (
      <div className="notas">
        <Tarjeta titulo="Tu valoración" n={mia} />
        {suya ? (
          <Tarjeta titulo={`Lo que dice ${p[otra].nombre}`} n={suya} />
        ) : (
          <div className="nota-oculta">
            <b>{z.otraHaValorado ? 'Ya te han valorado' : 'Esperando la otra valoración'}</b>
            <p>
              {z.cierreValoraciones
                ? `Si no la envían antes, la tuya se verá el ${fecha(z.cierreValoraciones)}.`
                : 'Se verán las dos a la vez.'}
            </p>
          </div>
        )}
      </div>
    );

  const claves = CRITERIOS[parte];
  const listo = claves.every((c) => puntos[c]) && repetiria !== null;
  return (
    <form
      className="valorar"
      onSubmit={(e) => {
        e.preventDefault();
        void hacer({ tipo: 'valorar', puntos, repetiria: repetiria === true, comentario });
      }}
    >
      <h2>¿Cómo ha ido con {p[otra].nombre}?</h2>
      <p>
        {z.otraHaValorado ? `Ya te han valorado. ` : ''}No verá tu nota hasta que hayáis enviado las dos
        {z.cierreValoraciones ? ` o llegue el ${fecha(z.cierreValoraciones)}` : ''}. Después no se puede cambiar.
      </p>
      {claves.map((c) => (
        <fieldset key={c} className="puntuar">
          <legend>{CRITERIO[c]}</legend>
          <div>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= (puntos[c] ?? 0) ? 'on' : ''}>
                <input
                  type="radio"
                  name={c}
                  value={n}
                  checked={puntos[c] === n}
                  onChange={() => setPuntos((l) => ({ ...l, [c]: n }))}
                />
                <span className="solo-lector">
                  {n}: {PALABRA[n]}
                </span>
              </label>
            ))}
            <span aria-hidden="true">{PALABRA[puntos[c] ?? 0]}</span>
          </div>
        </fieldset>
      ))}
      <fieldset className="si-no">
        <legend>¿Volverías a trabajar con esta empresa?</legend>
        {([true, false] as const).map((v) => (
          <label key={String(v)}>
            <input type="radio" name="repetiria" checked={repetiria === v} onChange={() => setRepetiria(v)} />
            {v ? 'Sí' : 'No'}
          </label>
        ))}
      </fieldset>
      <div className="campo">
        <label htmlFor="comentario">Comentario (opcional)</label>
        <textarea
          id="comentario"
          rows={3}
          maxLength={1000}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
        />
      </div>
      <button type="submit" className="boton" disabled={ocupado || !listo}>
        Enviar la valoración
      </button>
    </form>
  );
}

function Tarjeta({ titulo, n }: { titulo: string; n: Nota }) {
  return (
    <section aria-label={titulo} className="tarjeta-nota">
      <h2>{titulo}</h2>
      <ul>
        {Object.entries(n.puntos).map(([c, v]) => (
          <li key={c} className="fila">
            <span>{CRITERIO[c]}</span>
            <Estrellas nota={v} />
          </li>
        ))}
      </ul>
      {n.comentario ? <blockquote>{n.comentario}</blockquote> : null}
      <p>{n.repetiria ? 'Repetiría.' : 'No repetiría.'}</p>
    </section>
  );
}
