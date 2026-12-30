import { cancelado, estaAbierta, firmado, TIPOS_INCIDENCIA, type Incidencia, type TipoIncidencia } from '@landu/core';
import { useId, useState } from 'react';
import { fecha, fechaHora, INCIDENCIA, plazo, TIPO } from '@/lib/zona-textos';
import { EnviarTexto } from './EnviarTexto';
import { Marca, Vacio } from './Piezas';
import type { PropsPestana } from './contexto';

const PASOS = ['Abierta', 'Contestada', 'Mediación', 'Cerrada'];
const paso = (i: Incidencia) =>
  estaAbierta(i) ? { abierta: 0, respondida: 1, mediacion: 2, propuesta: 2, resuelta: 3, sin_acuerdo: 3 }[i.estado] : 3;

export function Incidencias(props: PropsPestana) {
  const { proyecto: p } = props.z;
  const [nueva, setNueva] = useState(false);
  const abiertas = p.incidencias.filter(estaAbierta);
  const cerradas = p.incidencias.filter((i) => !estaAbierta(i)).reverse();
  return (
    <>
      {nueva ? (
        <Abrir {...props} cerrar={() => setNueva(false)} />
      ) : cancelado(p) ? null : firmado(p) ? (
        <button type="button" className="boton suave" onClick={() => setNueva(true)}>
          Abrir una incidencia
        </button>
      ) : (
        <Vacio>Podrás abrir incidencias cuando el proyecto haya empezado.</Vacio>
      )}
      {abiertas.map((i) => (
        <Ficha key={i.id} i={i} {...props} />
      ))}
      {!abiertas.length && !nueva && firmado(p) ? <Vacio>No hay ninguna incidencia abierta.</Vacio> : null}
      {cerradas.length ? (
        <section aria-label="Cerradas">
          <h2>Cerradas</h2>
          {cerradas.map((i) => (
            <Ficha key={i.id} i={i} {...props} />
          ))}
        </section>
      ) : null}
    </>
  );
}

function Abrir({ z, hacer, ocupado, cerrar }: PropsPestana & { cerrar: () => void }) {
  const id = useId();
  const [motivo, setMotivo] = useState<TipoIncidencia>('fallo');
  const [entregaId, setEntregaId] = useState('');
  const [urgente, setUrgente] = useState(false);
  return (
    <section aria-label="Nueva incidencia" className="caso">
      <h2>¿Qué ha pasado?</h2>
      <div className="par">
        <div className="campo">
          <label htmlFor={`${id}m`}>Motivo</label>
          <select id={`${id}m`} value={motivo} onChange={(e) => setMotivo(e.target.value as TipoIncidencia)}>
            {TIPOS_INCIDENCIA.map((t) => (
              <option key={t} value={t}>
                {TIPO[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={`${id}e`}>Sobre qué</label>
          <select id={`${id}e`} value={entregaId} onChange={(e) => setEntregaId(e.target.value)}>
            <option value="">El proyecto en general</option>
            {z.proyecto.entregas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.titulo}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="acepto">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        <span>Es urgente: nos impide trabajar. El plazo para contestar baja a 4 horas laborables.</span>
      </label>
      <EnviarTexto
        etiqueta="Cuéntalo con un ejemplo"
        boton="Abrir la incidencia"
        ocupado={ocupado}
        enviar={async (texto) => {
          const bien = await hacer({ tipo: 'abrir', motivo, entregaId: entregaId || null, urgente, texto });
          if (bien) cerrar();
          return bien;
        }}
      />
      <button type="button" className="enlace" onClick={cerrar}>
        Cancelar
      </button>
    </section>
  );
}

function Ficha({ i, z, parte, hacer, ocupado }: PropsPestana & { i: Incidencia }) {
  const [mediar, setMediar] = useState(false);
  const p = z.proyecto;
  const abierta = estaAbierta(i);
  const mia = i.de === parte;
  const vencida = i.estado === 'abierta' && new Date(i.responderAntes) < new Date();
  const [estado, tono] = INCIDENCIA[i.estado];
  const entrega = p.entregas.find((e) => e.id === i.entregaId);
  const contenido = (
    <>
      <ol className="charla">
        {p.mensajes
          .filter((m) => m.incidenciaId === i.id)
          .map((m) => (
            <li key={m.id} className={m.de === parte ? 'mio' : m.de === 'landu' ? 'landu' : ''}>
              <span>
                {m.de === 'landu' ? 'Landu' : `${m.persona}, ${p[m.de].nombre}`}. {fechaHora(m.at)}
              </span>
              <p>{m.texto}</p>
            </li>
          ))}
      </ol>
      {i.estado === 'propuesta' ? (
        <div className="salida">
          <b>Landu propone: {i.medida}</b>
          {i.acepta[parte] ? (
            <p>Ya la has aceptado. Falta que la acepte la otra parte.</p>
          ) : (
            <div className="botones">
              {([true, false] as const).map((acepta) => (
                <button
                  key={String(acepta)}
                  type="button"
                  className={acepta ? 'boton' : 'boton suave'}
                  disabled={ocupado}
                  onClick={() => void hacer({ tipo: 'contestar_medida', incidenciaId: i.id, acepta })}
                >
                  {acepta ? 'Aceptar esta salida' : 'No la acepto'}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
      {abierta ? (
        <>
          {mediar ? (
            <EnviarTexto
              etiqueta="Qué sigue sin estar resuelto"
              boton="Pedir que medie Landu"
              ocupado={ocupado}
              enviar={async (texto) => {
                const bien = await hacer({ tipo: 'mediar', incidenciaId: i.id, texto });
                if (bien) setMediar(false);
                return bien;
              }}
            />
          ) : (
            <EnviarTexto
              etiqueta={mia ? 'Añadir algo más' : 'Tu respuesta'}
              boton={mia ? 'Añadir' : 'Contestar'}
              suave={mia}
              ocupado={ocupado}
              enviar={(texto) => hacer({ tipo: 'responder', incidenciaId: i.id, texto })}
            />
          )}
          <div className="botones">
            {mia ? (
              <button
                type="button"
                className="boton"
                disabled={ocupado}
                onClick={() => void hacer({ tipo: 'resolver', incidenciaId: i.id })}
              >
                Está resuelta
              </button>
            ) : null}
            {!mediar && (i.estado === 'respondida' || vencida) ? (
              <button type="button" className="boton suave" onClick={() => setMediar(true)}>
                No se arregla: pedir mediación
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  );
  const cabecera = (
    <>
      <span className="fila">
        <b className="titulo">{TIPO[i.tipo]}</b>
        <Marca tono={tono}>{estado}</Marca>
      </span>
      <span>
        {entrega ? `Sobre «${entrega.titulo}». ` : ''}Abierta por {p[i.de].nombre} el {fecha(i.abiertaAt)}
        {i.cerradaAt ? ` y cerrada el ${fecha(i.cerradaAt)}` : ''}.
      </span>
    </>
  );
  if (!abierta)
    return (
      <details className="caso">
        <summary>{cabecera}</summary>
        {contenido}
      </details>
    );
  return (
    <article className="caso" aria-label={TIPO[i.tipo]}>
      {cabecera}
      <ol className="pasos">
        {PASOS.map((nombre, n) => (
          <li key={nombre} className={n < paso(i) ? 'hecho' : n === paso(i) ? 'ahora' : ''}>
            {nombre}
          </li>
        ))}
      </ol>
      {i.estado === 'abierta' ? (
        <p className={vencida ? 'aviso mal' : 'aviso'}>
          {mia ? 'Plazo de la otra parte para contestar. ' : 'Tienes que contestar. '}
          {plazo(i.responderAntes, vencida)}.
        </p>
      ) : null}
      {contenido}
    </article>
  );
}
