import type { InicioZona, ListaLicitaciones } from '@landu/contracts';
import type { Parte, ResumenLicitacion } from '@landu/core';
import { quedan, rutaFicha } from '@/lib/licitaciones';
import { EJEMPLOS_RETO, TOP, nota, plazo, QUE_RETO, tareaEn } from '@/lib/zona-textos';
import type { Adjunto } from '@/lib/asistente';
import type { ZonaApi } from '@/lib/zona-api';
import { ContarReto } from './ContarReto';
import { Ir } from './contexto';
import { textoPorDecidir } from './Ideas';
import type { Guardado } from './Guardar';
import { LicitacionesParaTi } from './Licitaciones';
import { PrimerosPasos } from './PrimerosPasos';
import { Emblema, Icono, Marca, Vacio } from './Piezas';
import { TarjetaProyecto } from './Proyectos';
import { EnRevision, SITUACION_VIVA, TarjetaReto } from './Retos';

export function Inicio({
  api,
  datos,
  contar,
  licitaciones,
  guardado,
  porCerrar,
}: {
  api: ZonaApi;
  datos: InicioZona;
  contar: (texto: string, adjuntos: Adjunto[]) => void;
  licitaciones: ListaLicitaciones | null | 'fallo';
  guardado: Guardado;
  /** Guardadas a las que se les acaba el plazo. */
  porCerrar: ResumenLicitacion[];
}) {
  const { yo, tareas, proyectos, tareasRetos, retos, reputacion: r, ideasPorDecidir, primerosPasos } = datos;
  const activos = proyectos.filter((p) => p.estado !== 'terminado' && p.estado !== 'cancelado');
  const vivos = retos.filter((x) => SITUACION_VIVA.includes(x.situacion)).slice(0, 4);
  // Si la guía está a la vista, ya se lo dice ella.
  const sinPerfil = yo.parte === 'proveedor' && !yo.perfil && !primerosPasos.length;
  // Quien acaba de llegar no tiene nota, racha ni proyectos: en su lugar, qué hacer primero.
  const estrena = !proyectos.length && primerosPasos.length > 0;
  const sinReto = primerosPasos.some((p) => p.que === 'reto' && !p.hecho);
  const hayTareas = Boolean(tareas.length || tareasRetos.length || ideasPorDecidir || sinPerfil || porCerrar.length);
  return (
    <>
      <h1>Hola, {yo.persona.split(' ')[0]}</h1>
      {yo.parte === 'cliente' ? (
        <ContarReto api={api} datos={datos} contar={contar} ejemplos={sinReto ? EJEMPLOS_RETO : []} />
      ) : null}
      {yo.enRevision && yo.parte === 'proveedor' ? <EnRevision datos={datos} /> : null}
      <PrimerosPasos api={api} datos={datos} />
      {estrena ? null : <Marcador r={r} parte={yo.parte} />}
      {hayTareas || !estrena ? (
        <section aria-label="Te toca a ti">
          <h2>Te toca a ti</h2>
          {hayTareas ? (
            <ul className="lista">
              {sinPerfil ? (
                <li>
                  <Ir a="perfil">
                    <span>
                      <b>Completa tu perfil</b>
                      <span>Sin él, no te llegan los retos que piden algo concreto.</span>
                    </span>
                  </Ir>
                </li>
              ) : null}
              {ideasPorDecidir ? (
                <li>
                  <Ir a="ideas">
                    <span>
                      <b>Decide qué hacéis con las ideas nuevas</b>
                      <span>{textoPorDecidir(ideasPorDecidir)}</span>
                    </span>
                  </Ir>
                </li>
              ) : null}
              {porCerrar.map((l) => (
                <li key={l.ruta}>
                  <Ir a={rutaFicha(l).slice(1)}>
                    <span>
                      <b>Se acaba el plazo de una licitación guardada</b>
                      <span className="recorta">{l.titulo}</span>
                    </span>
                    <Marca tono="ojo">{quedan(l.cierra, new Date().toISOString())}</Marca>
                  </Ir>
                </li>
              ))}
              {tareasRetos.map((t) => (
                <li key={`${t.retoId}${t.que}`}>
                  <Ir a={`retos/${t.retoId}`}>
                    <span>
                      <b>{QUE_RETO[t.que]}</b>
                      <span className="recorta">{t.reto}</span>
                    </span>
                    {t.antesDe ? <Marca tono="ojo">{plazo(t.antesDe, false)}</Marca> : null}
                  </Ir>
                </li>
              ))}
              {tareas.map((t, i) => (
                <li key={`${t.proyectoId}${t.que}${i}`}>
                  <Ir a={`proyectos/${t.proyectoId}/${t.pestana}`}>
                    <span>
                      <b>{tareaEn(t)}</b>
                      <span className="recorta">
                        {t.proyecto}
                        {t.detalle ? `. ${t.detalle}` : ''}
                      </span>
                    </span>
                    {t.antesDe ? <Marca tono={t.vencida ? 'mal' : 'ojo'}>{plazo(t.antesDe, t.vencida)}</Marca> : null}
                  </Ir>
                </li>
              ))}
            </ul>
          ) : (
            <Vacio>No tienes nada pendiente.</Vacio>
          )}
        </section>
      ) : null}
      {vivos.length ? (
        <section aria-label="Retos">
          <h2>{yo.parte === 'cliente' ? 'Tus retos' : 'Retos abiertos'}</h2>
          <div className="rejilla">
            {vivos.map((x) => (
              <TarjetaReto key={x.id} r={x} />
            ))}
          </div>
        </section>
      ) : null}
      {estrena ? null : (
        <section aria-label="Proyectos en marcha">
          <h2>En marcha</h2>
          {activos.length ? (
            <div className="rejilla">
              {activos.map((p) => (
                <TarjetaProyecto key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <Vacio>Ahora mismo no hay ningún proyecto en marcha.</Vacio>
          )}
        </section>
      )}
      {yo.parte === 'proveedor' ? (
        <LicitacionesParaTi lista={licitaciones} perfil={yo.perfil} guardado={guardado} />
      ) : null}
    </>
  );
}

function Marcador({ r, parte }: { r: InicioZona['reputacion']; parte: Parte }) {
  const recibidas = r.sinCerrar.length;
  return (
    <Ir a="perfil/reputacion" className="marcador">
      <Emblema progreso={r.camino?.progreso ?? null} tamano={84} />
      <span className="marcador-top">
        <b>{r.camino ? `Tu camino a ${TOP}` : `Eres ${TOP}`}</b>
        <span>{r.camino ? `Llevas el ${r.camino.progreso} %` : 'Cumples todo lo que hace falta'}</span>
      </span>
      <span className="dato">
        <b>{r.nota === null ? '–' : nota(r.nota)}</b>
        {r.nota === null ? 'Sin nota todavía' : 'Tu nota sobre 5'}
      </span>
      <span className="dato">
        <b>
          {r.aTiempo.racha}
          <Icono de="llama" />
        </b>
        {parte === 'proveedor' ? 'Entregas a tiempo seguidas' : 'Revisiones a tiempo seguidas'}
      </span>
      <span className={recibidas ? 'dato alerta' : 'dato'}>
        <b>{recibidas}</b>
        Incidencias por cerrar
      </span>
    </Ir>
  );
}
