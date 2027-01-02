import type { ProyectoZona } from '@landu/contracts';
import { cancelado, type Accion, type Parte } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos, dinero, ENTREGA, fecha, fechaHora, PARTE, plazo, tareaEn } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { Entregas } from './Entregas';
import type { PropsPestana } from './contexto';
import { EnviarTexto } from './EnviarTexto';
import { Incidencias } from './Incidencias';
import { Fama, Marca, Vacio } from './Piezas';
import { Valoracion } from './Valoracion';

const PESTANAS = [
  ['', 'Resumen'],
  ['mensajes', 'Mensajes'],
  ['acuerdo', 'Acuerdo'],
  ['entregas', 'Entregas y pagos'],
  ['incidencias', 'Incidencias'],
  ['valoracion', 'Valoración'],
] as const;

export function Proyecto({
  api,
  id,
  parte,
  pestana = '',
  alCambiar,
  recarga,
}: {
  api: ZonaApi;
  id: string;
  parte: Parte;
  pestana?: string;
  alCambiar: () => Promise<unknown>;
  recarga: number;
}) {
  const [z, setZ] = useState<ProyectoZona | null>(null);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setZ(await api.proyecto(id));
    } catch (e) {
      setAviso(
        e instanceof ErrorZona && (e.estado === 404 || e.estado === 400)
          ? 'Este proyecto no existe o no es tuyo.'
          : 'No se ha podido abrir el proyecto. Recarga la página para probar otra vez.',
      );
    }
  }, [api, id]);
  useEffect(() => void cargar(), [cargar, recarga]);

  // En el móvil las pestañas no caben: la elegida se trae a la vista.
  const pestanas = useRef<HTMLElement>(null);
  const abierto = z !== null;
  useEffect(() => {
    const barra = pestanas.current;
    const actual = barra?.querySelector<HTMLElement>('[aria-current]');
    if (barra && actual) barra.scrollLeft = actual.offsetLeft - barra.offsetLeft - 40;
  }, [pestana, abierto]);

  async function hacer(a: Accion): Promise<boolean> {
    if (!z) return false;
    setOcupado(true);
    setAviso('');
    try {
      setZ(await api.actuar(id, z.proyecto.version, a));
      void alCambiar();
      return true;
    } catch (e) {
      const conflicto = e instanceof ErrorZona && e.estado === 409;
      if (conflicto) await cargar();
      else if (e instanceof ErrorZona && e.estado === 401) await alCambiar();
      setAviso((e instanceof ErrorZona && e.message) || 'No se ha podido guardar. Prueba otra vez en un momento.');
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const error = aviso ? (
    <p className="aviso mal" role="alert">
      {aviso}
    </p>
  ) : null;
  if (!z) return error ?? <p role="status">Abriendo el proyecto…</p>;

  const p = z.proyecto;
  const otra = parte === 'cliente' ? 'proveedor' : 'cliente';
  const props = { z, parte, hacer, ocupado };
  const mias = (t: string) => z.tareas.filter((x) => x.para === parte && x.pestana === t).length;
  return (
    <>
      <p className="migas">
        <Ir a="proyectos">Proyectos</Ir>
      </p>
      <h1>{p.titulo}</h1>
      <div className="con-quien">
        <b>Con {p[otra].nombre}</b>
        <Fama de={z.otra} />
        {cancelado(p) ? <Marca tono="neutro">Cancelado</Marca> : null}
      </div>
      <nav ref={pestanas} className="pestanas" aria-label="Partes del proyecto">
        {PESTANAS.map(([t, nombre]) => (
          <Ir key={t} a={`proyectos/${id}${t && `/${t}`}`} actual={pestana === t}>
            {nombre}
            {mias(t) ? (
              <span className="globo">
                {mias(t)}
                <span className="solo-lector"> pendientes</span>
              </span>
            ) : null}
          </Ir>
        ))}
      </nav>
      {error}
      {pestana === '' ? <Resumen {...props} /> : null}
      {pestana === 'mensajes' ? <Mensajes {...props} /> : null}
      {pestana === 'acuerdo' ? <Acuerdo {...props} /> : null}
      {pestana === 'entregas' ? <Entregas {...props} /> : null}
      {pestana === 'incidencias' ? <Incidencias {...props} /> : null}
      {pestana === 'valoracion' ? <Valoracion {...props} /> : null}
    </>
  );
}

/** Pedir que se cancele, contestar o decir que ya lo está. */
function Cancelar({ z, parte, hacer, ocupado }: PropsPestana) {
  const [abierto, setAbierto] = useState(false);
  const p = z.proyecto;
  const c = p.cancelacion;
  const firmado = Boolean(p.firmas.cliente && p.firmas.proveedor);
  if (p.entregas.every((e) => e.estado === 'aprobada')) return null;
  if (c?.cerradaAt)
    return (
      <section aria-label="Cancelado">
        <h2>Proyecto cancelado</h2>
        <p>
          Lo pidió {p[c.de].nombre} y quedó cancelado el {fecha(c.cerradaAt)}. Motivo: {c.motivo}
        </p>
        {firmado ? <p>Lo que ya estaba aprobado se paga igual.</p> : null}
      </section>
    );
  if (c)
    return (
      <section aria-label="Cancelación pedida">
        <div className="salida">
          <b>
            {c.de === parte ? 'Has pedido' : `${p[c.de].nombre} ha pedido`} cancelar el proyecto el {fecha(c.at)}
          </b>
          <p>{c.motivo}</p>
          <p>Lo ya aprobado se paga igual. Lo que no se ha entregado no se hace ni se paga.</p>
          <div className="botones">
            {c.de === parte ? null : (
              <button
                type="button"
                className="boton"
                disabled={ocupado}
                onClick={() => void hacer({ tipo: 'contestar_cancelacion', acepta: true })}
              >
                Aceptar y cancelar
              </button>
            )}
            <button
              type="button"
              className="boton suave"
              disabled={ocupado}
              onClick={() => void hacer({ tipo: 'contestar_cancelacion', acepta: false })}
            >
              {c.de === parte ? 'Retirar la petición' : 'No acepto'}
            </button>
          </div>
        </div>
      </section>
    );
  if (!abierto)
    return (
      <p>
        <button type="button" className="enlace" onClick={() => setAbierto(true)}>
          {firmado ? 'Pedir que se cancele el proyecto' : 'No quiero seguir con este acuerdo'}
        </button>
      </p>
    );
  return (
    <section aria-label="Cancelar" className="estrecha">
      <EnviarTexto
        etiqueta={
          firmado
            ? 'Por qué (lo leen la otra parte y Landu, y la otra parte tiene que aceptarlo)'
            : 'Por qué (lo leen la otra parte y Landu)'
        }
        boton={firmado ? 'Pedir la cancelación' : 'Cancelar el acuerdo'}
        suave
        maximo={1000}
        ocupado={ocupado}
        enviar={(motivo) => hacer({ tipo: 'cancelar', motivo })}
      />
    </section>
  );
}

function Resumen({ z, parte }: PropsPestana) {
  const p = z.proyecto;
  return (
    <>
      <section aria-label="Siguiente paso">
        <h2>Siguiente paso</h2>
        {z.tareas.length ? (
          <ul className="lista">
            {z.tareas.map((t, i) => (
              <li key={i} className={t.para === parte ? '' : 'de-otro'}>
                <Ir a={`proyectos/${p.id}/${t.pestana}`}>
                  <span>
                    <b>{tareaEn(t)}</b>
                    <span className="recorta">
                      {t.para === parte
                        ? 'Te toca a ti'
                        : `Le toca a ${t.para === 'landu' ? 'Landu' : p[t.para].nombre}`}
                      {t.detalle ? `. ${t.detalle}` : ''}
                    </span>
                  </span>
                  {t.antesDe ? <Marca tono={t.vencida ? 'mal' : 'ojo'}>{plazo(t.antesDe, t.vencida)}</Marca> : null}
                </Ir>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio>Todo hecho. Este proyecto está cerrado.</Vacio>
        )}
      </section>
      <section aria-label="Cómo va">
        <h2>Cómo va</h2>
        <ol className="camino">
          {p.entregas.map((e) => (
            <li key={e.id} className={e.estado}>
              <b>{e.titulo}</b>
              <span>
                {e.estado === 'aprobada'
                  ? `Aprobada el ${fecha(e.envios.at(-1)!.revisadoAt!)}`
                  : `${ENTREGA[e.estado][0]}, para el ${fecha(e.vence)}`}
              </span>
              <span>{dinero(e.importeCent)}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function Mensajes({ z, parte, hacer, ocupado }: PropsPestana) {
  const generales = z.proyecto.mensajes.filter((m) => !m.incidenciaId);
  return (
    <section aria-label="Mensajes" className="estrecha">
      <p className="entradilla">Landu puede leerlos si tiene que mediar.</p>
      {generales.length ? (
        <ol className="charla">
          {generales.map((m) => (
            <li key={m.id} className={m.de === parte ? 'mio' : ''}>
              <span>
                {m.persona}, {PARTE[m.de].toLowerCase()}. {fechaHora(m.at)}
              </span>
              <p>{m.texto}</p>
            </li>
          ))}
        </ol>
      ) : (
        <Vacio>Todavía no hay mensajes.</Vacio>
      )}
      <EnviarTexto
        etiqueta="Tu mensaje"
        boton="Enviar"
        ocupado={ocupado}
        enviar={(texto) => hacer({ tipo: 'mensaje', texto })}
      />
    </section>
  );
}

function Acuerdo({ z, parte, hacer, ocupado }: PropsPestana) {
  const p = z.proyecto;
  return (
    <>
      <section aria-label="Lo acordado" className="acuerdo">
        {p.resumen ? (
          <>
            <h2>Qué se quiere resolver</h2>
            <p className="con-saltos">{p.resumen}</p>
          </>
        ) : null}
        <h2>{cuantos(p.entregas.length, 'entrega', 'entregas')}</h2>
        <ol className="partidas">
          {p.entregas.map((e) => (
            <li key={e.id}>
              <span className="fila">
                <b>{e.titulo}</b>
                <b>{dinero(e.importeCent)}</b>
              </span>
              <span>Para el {fecha(e.vence)}. Se da por buena si:</span>
              <ul>
                {e.criterios.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <p className="fila total">
          <b>Total</b>
          <b>{dinero(p.entregas.reduce((s, e) => s + e.importeCent, 0))}</b>
        </p>
        {p.condiciones ? (
          <>
            <h2>Condiciones</h2>
            <p className="con-saltos">{p.condiciones}</p>
          </>
        ) : null}
        <h2>Si algo falla</h2>
        <p>
          Se abre una incidencia. La otra parte tiene 2 días laborables para contestar, o 4 horas laborables si es
          urgente. Si no se arregla, media Landu y la salida tienen que aceptarla los dos.
        </p>
      </section>
      <section aria-label="Aceptación">
        <h2>Aceptación</h2>
        <ul className="firmas">
          {(['cliente', 'proveedor'] as const).map((x) => (
            <li key={x}>
              <b>{p[x].nombre}</b>
              {p.firmas[x] ? (
                <Marca tono="bien">
                  Aceptado por {p.firmas[x].persona} el {fecha(p.firmas[x].at)}
                </Marca>
              ) : (
                <Marca tono="ojo">Pendiente</Marca>
              )}
            </li>
          ))}
        </ul>
        {p.firmas[parte] || p.cancelacion ? null : (
          <>
            <button
              type="button"
              className="boton"
              disabled={ocupado}
              onClick={() => void hacer({ tipo: 'aceptar_acuerdo' })}
            >
              Aceptar el acuerdo
            </button>
            <p className="nota-pie">El proyecto empieza cuando lo aceptáis los dos.</p>
          </>
        )}
      </section>
      <Cancelar z={z} parte={parte} hacer={hacer} ocupado={ocupado} />
    </>
  );
}
