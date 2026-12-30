import type { InicioZona, RelacionZona } from '@landu/contracts';
import { type IncidenciaRecibida, type Reputacion as Datos, type IdLogro } from '@landu/core';
import { useEffect, useState, type CSSProperties } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import {
  avance,
  CRITERIO,
  cuantos,
  dinero,
  fecha,
  fechaCorta,
  INCIDENCIA,
  LOGRO,
  mesCorto,
  TOP,
  nota,
  requisito,
  TIPO,
} from '@/lib/zona-textos';
import { Ir } from './contexto';
import { Emblema, Estrellas, Fama, Icono, Marca, Vacio, type NombreIcono } from './Piezas';

/** Reputación del proveedor y perfil del cliente: lo mismo, con sus palabras. */
export function Reputacion({ api, datos: { yo, reputacion: r } }: { api: ZonaApi; datos: InicioZona }) {
  const proveedor = yo.parte === 'proveedor';
  return (
    <>
      <h1>{proveedor ? 'Tu reputación' : yo.empresa}</h1>
      <p className="entradilla">
        {proveedor
          ? 'Sale de lo que pasa en tus proyectos: las notas de tus clientes, los plazos y las incidencias.'
          : 'Tus proveedores y cómo trabajas con ellos. Un buen perfil ayuda a que los mejores equipos quieran tus retos.'}
      </p>
      <Cabecera r={r} />
      {proveedor ? null : <Relaciones api={api} parte="cliente" />}
      <IncidenciasMes r={r} />
      <section aria-label="Lo que valoran">
        <h2>{proveedor ? 'Lo que valoran tus clientes' : 'Lo que valoran tus proveedores'}</h2>
        {r.valoraciones ? (
          <div className="valoran">
            <ul className="barras">
              {r.criterios.map((c) => (
                <li key={c.clave}>
                  <span>{CRITERIO[c.clave]}</span>
                  <b>{nota(c.nota!)}</b>
                  <i style={{ '--v': `${(c.nota! / 5) * 100}%` } as CSSProperties} />
                </li>
              ))}
            </ul>
            <Tendencia r={r} />
          </div>
        ) : (
          <Vacio>
            Todavía no tienes valoraciones. Llegan al terminar cada proyecto, cuando las dos partes han enviado la suya.
          </Vacio>
        )}
      </section>
      <Logros r={r} />
      {r.opiniones.length ? (
        <section aria-label="Últimas opiniones">
          <h2>Últimas opiniones</h2>
          <ul className="opiniones">
            {r.opiniones.map((o) => (
              <li key={`${o.proyecto}${o.at}`}>
                <span className="fila">
                  <b>{o.de}</b>
                  <Estrellas nota={o.nota} />
                </span>
                {o.comentario ? <p>{o.comentario}</p> : null}
                <span>
                  {o.proyecto}. {fecha(o.at)}
                  {o.repetiria ? '. Repetiría' : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {proveedor ? <Relaciones api={api} parte="proveedor" /> : null}
      <p className="nota-pie">
        La nota y los porcentajes cuentan el último año. Los demás ven si eres {TOP} y, a partir de tres valoraciones,
        tu nota y tus plazos. Las opiniones y las incidencias solo las ves tú.
      </p>
    </>
  );
}

function Cabecera({ r }: { r: Datos }) {
  return (
    <section aria-label={`${TOP} y tu nota`} className="reputacion">
      <div className="hacia-top">
        <Emblema progreso={r.camino?.progreso ?? null} />
        <div>
          <h2>{r.camino ? `Tu camino a ${TOP}` : `Eres ${TOP}`}</h2>
          <p>
            {r.camino
              ? `Llevas el ${r.camino.progreso} %. Es la distinción de quienes mejor trabajan en Landu, y ${r.parte === 'proveedor' ? 'los clientes la ven junto a tus propuestas' : 'los proveedores la ven en tus retos'}.`
              : `${r.parte === 'proveedor' ? 'Los clientes lo ven junto a tus propuestas' : 'Los proveedores lo ven en tus retos'}. Se mantiene mientras cumplas lo mismo en el último año.`}
          </p>
        </div>
      </div>
      <div className="puntuacion">
        <span>Tu nota</span>
        {r.nota === null ? (
          <>
            <b className="grande">–</b>
            <p>Llegará con tu primera valoración.</p>
          </>
        ) : (
          <>
            <b className="grande">{nota(r.nota)}</b>
            <Estrellas nota={r.nota} />
            <p>
              {cuantos(r.valoraciones, 'valoración', 'valoraciones')}.{' '}
              {r.faltan
                ? `${r.faltan === 1 ? 'Falta' : 'Faltan'} ${r.faltan} para que la vean los demás.`
                : `El ${r.repetirian} % repetiría.`}
            </p>
          </>
        )}
      </div>
      {r.camino ? (
        <div className="subir">
          <h3>Lo que hace falta</h3>
          <ul>
            {r.camino.requisitos.map((q) => (
              <li key={q.que} className={q.cumple ? 'si' : ''}>
                <span className="fila">
                  <span>
                    <span className="solo-lector">{q.cumple ? 'Cumplido: ' : 'Falta: '}</span>
                    {requisito(q, r.parte)}
                  </span>
                  <b>{avance(q)}</b>
                </span>
                <i
                  style={
                    {
                      '--v': `${q.cumple ? 100 : q.meta ? Math.min(100, ((q.actual ?? 0) / q.meta) * 100) : 0}%`,
                    } as CSSProperties
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Tendencia({ r }: { r: Datos }) {
  return (
    <figure className="tendencia">
      <figcaption>Tu nota, mes a mes</figcaption>
      <ol>
        {r.tendencia.map((m) => (
          <li
            key={m.mes}
            title={m.nota === null ? 'Sin valoraciones' : cuantos(m.cuantas, 'valoración', 'valoraciones')}
          >
            <b>{m.nota === null ? '–' : nota(m.nota)}</b>
            <i style={{ '--v': `${((m.nota ?? 0) / 5) * 100}%` } as CSSProperties} />
            <span>{mesCorto(m.mes)}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

const DIA = 86_400_000;

function IncidenciasMes({ r }: { r: Datos }) {
  const { mes } = r;
  const desde = Date.parse(mes.desde);
  const hasta = desde + 30 * DIA;
  const x = (t: number) => Math.max(0, Math.min(100, ((t - desde) / (hasta - desde)) * 100));
  const cifras: [number, string, string][] = [
    [mes.abiertas, 'Recibidas', ''],
    [mes.resueltas, 'Resueltas', 'bien'],
    [mes.mediadas, 'Con mediación', ''],
    [r.sinCerrar.length, 'Siguen abiertas', r.sinCerrar.length ? 'mal' : ''],
  ];
  return (
    <section aria-label="Incidencias del último mes">
      <h2>Incidencias del último mes</h2>
      <dl className="cifras-zona cuatro">
        {cifras.map(([n, texto, tono]) => (
          <div key={texto} className={tono}>
            <dt>{texto}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      {r.incidenciasMes.length ? (
        <figure className="calendario">
          <figcaption>
            Cuánto duró cada una
            {mes.enPlazo + mes.tarde ? `. Has contestado en plazo ${mes.enPlazo} de ${mes.enPlazo + mes.tarde}` : ''}
          </figcaption>
          <ul>
            {r.incidenciasMes.map((i) => {
              const a = x(Date.parse(i.abiertaAt));
              const b = i.cerradaAt ? x(Date.parse(i.cerradaAt)) : 100;
              const [estado, tono] = INCIDENCIA[i.estado];
              return (
                <li key={i.id}>
                  <Ir a={`proyectos/${i.proyectoId}/incidencias`}>
                    <span>
                      <b>{TIPO[i.tipo]}</b>
                      <span>{i.con}</span>
                    </span>
                    <span className="franja" aria-hidden="true">
                      <i
                        className={!i.cerradaAt ? 'mal' : tono}
                        style={{ left: `${Math.min(a, 97)}%`, width: `${Math.max(3, b - a)}%` }}
                      />
                    </span>
                    <span>
                      <Marca tono={!i.cerradaAt ? 'mal' : tono}>{estado}</Marca>
                      <small>
                        {fechaCorta(i.abiertaAt)}
                        {i.cerradaAt ? ` a ${fechaCorta(i.cerradaAt)}` : ' hasta hoy'}
                      </small>
                    </span>
                  </Ir>
                </li>
              );
            })}
          </ul>
          <p className="eje" aria-hidden="true">
            <span>{fechaCorta(mes.desde)}</span>
            <span>{fechaCorta(new Date(desde + 15 * DIA).toISOString())}</span>
            <span>Hoy</span>
          </p>
        </figure>
      ) : (
        <Vacio>Ninguna incidencia en los últimos 30 días.</Vacio>
      )}
      <SinResolver titulo="Sin resolver" lista={r.sinCerrar} />
      <SinResolver titulo="Cerradas sin solución en el último año" lista={r.sinSolucion} />
    </section>
  );
}

function SinResolver({ titulo, lista }: { titulo: string; lista: IncidenciaRecibida[] }) {
  if (!lista.length) return null;
  return (
    <div className="sin-resolver">
      <h3>
        {titulo} ({lista.length})
      </h3>
      <ul className="lista">
        {lista.map((i) => (
          <li key={i.id}>
            <Ir a={`proyectos/${i.proyectoId}/incidencias`}>
              <span>
                <b>{TIPO[i.tipo]}</b>
                <span>
                  {i.con}, {i.proyecto}. Abierta el {fecha(i.abiertaAt)}
                </span>
              </span>
              <Marca tono="mal">{INCIDENCIA[i.estado][0]}</Marca>
            </Ir>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ICONO_LOGRO: Record<IdLogro, NombreIcono> = {
  primera: 'visto',
  racha: 'llama',
  responde: 'bocadillo',
  sin_mediar: 'manos',
  repiten: 'corona',
  pleno: 'estrella',
};

function Logros({ r }: { r: Datos }) {
  const hechos = r.logros.filter((l) => l.conseguido).length;
  return (
    <section aria-label="Logros">
      <h2>Logros</h2>
      <p>
        {hechos} de {r.logros.length}. Los que consigues no se pierden.
      </p>
      <ul className="logros">
        {r.logros.map((l) => {
          const [nombre, detalle] = LOGRO[l.id][r.parte];
          return (
            <li key={l.id} className={l.conseguido ? 'si' : ''}>
              <span className="medalla">
                <Icono de={ICONO_LOGRO[l.id]} />
              </span>
              <b>{nombre}</b>
              <span>{detalle}</span>
              <small>{l.conseguido ? 'Conseguido' : `${l.progreso} de ${l.meta}`}</small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Relaciones({ api, parte }: { api: ZonaApi; parte: Datos['parte'] }) {
  const [lista, setLista] = useState<RelacionZona[] | null>(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    api.relaciones().then(setLista, () => setFallo(true));
  }, [api]);
  const cambiar = async (r: RelacionZona) => {
    try {
      setLista(await api.confiar(r.empresa.id, !r.confianza));
      setFallo(false);
    } catch {
      setFallo(true);
    }
  };
  const cliente = parte === 'cliente';
  const deConfianza = lista?.filter((r) => r.confianza) ?? [];
  const masTrabajo = [...(lista ?? [])].sort((a, b) => b.proyectos - a.proyectos || b.aprobadoCent - a.aprobadoCent);
  const tope = Math.max(1, ...masTrabajo.map((r) => r.proyectos));
  const estrella = (r: RelacionZona) => (
    <button type="button" className="confiar" aria-pressed={r.confianza} onClick={() => void cambiar(r)}>
      <Icono de="estrella" />
      {r.confianza ? 'De confianza' : 'Marcar de confianza'}
      <span className="solo-lector">: {r.empresa.nombre}</span>
    </button>
  );
  return (
    <section aria-label={cliente ? 'Tus proveedores' : 'Tus clientes'}>
      {fallo ? (
        <p className="aviso mal" role="alert">
          No se ha podido completar. Prueba otra vez en un momento.
        </p>
      ) : null}
      {deConfianza.length ? (
        <>
          <h2>{cliente ? 'Tus proveedores de confianza' : 'Tus clientes de confianza'}</h2>
          <ul className="rejilla confianza">
            {deConfianza.map((r) => (
              <li key={r.empresa.id}>
                <b className="titulo">{r.empresa.nombre}</b>
                <Fama de={r.reputacion} />
                <span>
                  {cuantos(r.proyectos, 'proyecto', 'proyectos')} contigo desde {new Date(r.desde).getFullYear()}
                  {r.tuNota === null ? '' : `. Tu nota: ${nota(r.tuNota)}`}
                </span>
                {estrella(r)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <h2>{cliente ? 'Con quién trabajas más' : 'Los clientes con los que trabajas más'}</h2>
      {lista && !lista.length ? (
        <Vacio>
          {cliente
            ? 'Aquí verás a tus proveedores en cuanto empiece un proyecto.'
            : 'Aquí verás a tus clientes en cuanto empiece un proyecto.'}
        </Vacio>
      ) : null}
      <ol className="ranking">
        {masTrabajo.map((r) => (
          <li key={r.empresa.id}>
            <span className="fila">
              <b className="titulo">{r.empresa.nombre}</b>
              {estrella(r)}
            </span>
            <i style={{ '--v': `${(r.proyectos / tope) * 100}%` } as CSSProperties} />
            <span className="fila">
              <span>
                {cuantos(r.proyectos, 'proyecto', 'proyectos')}
                {r.enMarcha ? `, ${r.enMarcha} en marcha` : ''}. {dinero(r.aprobadoCent)} aprobados
              </span>
              <span>
                {r.incidencias ? cuantos(r.incidencias, 'incidencia', 'incidencias') : 'Sin incidencias'}
                {r.sinCerrar ? `, ${r.sinCerrar} sin cerrar` : ''}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
