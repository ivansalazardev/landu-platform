import type { InicioZona } from '@landu/contracts';
import { TOP, cuantos, nota, plazo, QUE_RETO, tareaEn } from '@/lib/zona-textos';
import { ContarReto } from './ContarReto';
import { Ir } from './contexto';
import { textoPorDecidir } from './Ideas';
import { Emblema, Icono, Marca, Vacio } from './Piezas';
import { TarjetaProyecto } from './Proyectos';
import { SITUACION_VIVA, TarjetaReto } from './Retos';

export function Inicio({ datos, contar }: { datos: InicioZona; contar: (texto: string) => void }) {
  const { yo, tareas, proyectos, tareasRetos, retos, reputacion: r, ideasPorDecidir } = datos;
  const activos = proyectos.filter((p) => p.estado !== 'terminado' && p.estado !== 'cancelado');
  const vivos = retos.filter((x) => SITUACION_VIVA.includes(x.situacion)).slice(0, 4);
  const logro = r.logros.filter((l) => !l.conseguido).sort((a, b) => b.progreso / b.meta - a.progreso / a.meta)[0];
  const recibidas = r.sinCerrar.length;
  const sinPerfil = yo.parte === 'proveedor' && !yo.perfil;
  return (
    <>
      <h1>Hola, {yo.persona.split(' ')[0]}</h1>
      {yo.parte === 'cliente' ? <ContarReto equipo={false} asistente={datos.asistente} contar={contar} /> : null}
      <Ir a="perfil" className="marcador">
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
          {yo.parte === 'proveedor' ? 'Entregas a tiempo seguidas' : 'Revisiones a tiempo seguidas'}
        </span>
        <span className={recibidas ? 'dato alerta' : 'dato'}>
          <b>{recibidas}</b>
          Incidencias por cerrar
        </span>
      </Ir>
      <section aria-label="Te toca a ti">
        <h2>Te toca a ti</h2>
        {tareas.length || tareasRetos.length || ideasPorDecidir || sinPerfil ? (
          <ul className="lista">
            {sinPerfil ? (
              <li>
                <Ir a="retos">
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
      {logro ? (
        <p className="pista-logro">
          {logro.meta - logro.progreso === 1
            ? 'Te falta un paso para tu próximo logro.'
            : `Te faltan ${cuantos(logro.meta - logro.progreso, 'paso', 'pasos')} para tu próximo logro.`}{' '}
          <Ir a="perfil">Ver logros</Ir>
        </p>
      ) : null}
    </>
  );
}
