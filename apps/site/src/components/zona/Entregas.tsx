import { bloqueada, cancelado, type Entrega } from '@landu/core';
import { useState } from 'react';
import { dinero, ENTREGA, fecha, plazo } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { EnviarTexto } from './EnviarTexto';
import { Marca } from './Piezas';
import type { PropsPestana } from './contexto';

export function Entregas(props: PropsPestana) {
  const { proyecto: p, tareas } = props.z;
  return (
    <ol className="tramites">
      {p.entregas.map((e, i) => {
        const tarea = tareas.find((t) => t.pestana === 'entregas' && t.detalle === e.titulo);
        const ultimo = e.envios.at(-1);
        const anterior = e.envios.at(e.estado === 'cambios' ? -1 : -2);
        return (
          <li key={e.id} className={e.estado}>
            <div className="fila">
              <h2>
                {i + 1}. {e.titulo}
              </h2>
              <b className="precio">{dinero(e.importeCent)}</b>
            </div>
            <p className="fila">
              <span>{tarea?.antesDe ? plazo(tarea.antesDe, tarea.vencida) : `Acordada para el ${fecha(e.vence)}`}</span>
              {cancelado(p) && e.estado !== 'aprobada' ? (
                <Marca tono="neutro">No se hace</Marca>
              ) : (
                <Marca tono={ENTREGA[e.estado][1]}>{ENTREGA[e.estado][0]}</Marca>
              )}
            </p>
            {anterior?.motivo && e.estado !== 'aprobada' ? (
              <p className="aviso">
                <b>Cambios pedidos:</b> {anterior.motivo}
              </p>
            ) : null}
            {!cancelado(p) && props.parte === 'proveedor' && (e.estado === 'en_curso' || e.estado === 'cambios') ? (
              <Enviar e={e} {...props} />
            ) : (
              <ul className="criterios">
                {e.criterios.map((c, j) => {
                  const prueba = ultimo?.evidencias[j];
                  return (
                    <li key={j} className={ultimo ? (prueba ? 'si' : 'no') : ''}>
                      <b>{c}</b>
                      {ultimo ? <span>{prueba || 'El proveedor indica que todavía no se cumple'}</span> : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {!cancelado(p) && props.parte === 'cliente' && e.estado === 'enviada' ? <Revisar e={e} {...props} /> : null}
            {e.estado === 'aprobada' && ultimo ? (
              <p className="nota-pie">
                Aprobada por {ultimo.revisadoPor} el {fecha(ultimo.revisadoAt!)}.
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function Enviar({ e, hacer, ocupado }: PropsPestana & { e: Entrega }) {
  const [pruebas, setPruebas] = useState(() => e.envios.at(-1)?.evidencias ?? e.criterios.map(() => ''));
  const faltan = pruebas.filter((x) => !x.trim()).length;
  return (
    <form
      className="enviar-entrega"
      onSubmit={(ev) => {
        ev.preventDefault();
        void hacer({ tipo: 'enviar', entregaId: e.id, evidencias: pruebas });
      }}
    >
      <p>Explica cómo se cumple cada punto. Puedes pegar enlaces a un vídeo o un documento.</p>
      {e.criterios.map((c, i) => (
        <div className="campo" key={i}>
          <label htmlFor={`${e.id}-${i}`}>{c}</label>
          <textarea
            id={`${e.id}-${i}`}
            rows={2}
            maxLength={2000}
            value={pruebas[i]}
            onChange={(ev) => setPruebas((l) => l.map((x, j) => (j === i ? ev.target.value : x)))}
          />
        </div>
      ))}
      <button type="submit" className="boton" disabled={ocupado || faltan === e.criterios.length}>
        Enviar la entrega
      </button>
      {faltan && faltan < e.criterios.length ? (
        <p className="nota-pie">Los puntos vacíos se enviarán como pendientes de cumplir.</p>
      ) : null}
    </form>
  );
}

function Revisar({ z, e, hacer, ocupado }: PropsPestana & { e: Entrega }) {
  const [cambios, setCambios] = useState(false);
  const parada = bloqueada(z.proyecto, e.id);
  if (cambios)
    return (
      <EnviarTexto
        etiqueta="Qué falta o qué hay que cambiar"
        boton="Pedir los cambios"
        ocupado={ocupado}
        enviar={(motivo) => hacer({ tipo: 'pedir_cambios', entregaId: e.id, motivo })}
      />
    );
  return (
    <>
      {parada ? (
        <p className="aviso">
          Hay una incidencia abierta sobre esta entrega. No se puede aprobar hasta cerrarla.{' '}
          <Ir a={`proyectos/${z.proyecto.id}/incidencias`}>Ver la incidencia</Ir>
        </p>
      ) : null}
      <div className="botones">
        <button
          type="button"
          className="boton"
          disabled={ocupado || parada}
          onClick={() => void hacer({ tipo: 'aprobar', entregaId: e.id })}
        >
          Aprobar entrega de {dinero(e.importeCent)}
        </button>
        <button type="button" className="boton suave" disabled={ocupado} onClick={() => setCambios(true)}>
          Pedir cambios
        </button>
      </div>
      <p className="nota-pie">Al aprobarla, se la pagas directamente al proveedor.</p>
    </>
  );
}
