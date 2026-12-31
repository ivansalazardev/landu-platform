import type { FichaLicitacion as Ficha, ListaLicitaciones } from '@landu/contracts';
import { cierraPronto, diaMadrid, licitacionesPara, type PerfilProveedor, type ResumenLicitacion } from '@landu/core';
import { useEffect, useState, type ReactNode } from 'react';
import { euros, fechaLarga } from '@/lib/formato';
import {
  atrasada,
  filtrar,
  filtrosDe,
  plazo,
  punto,
  quedan,
  rutaFicha,
  siguenAbiertas,
  SIN_FILTRO,
  type Filtro,
} from '@/lib/licitaciones';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos } from '@/lib/zona-textos';
import { FichaLicitacion } from '../FichaLicitacion';
import { Titular } from './Ayuda';
import { Ir } from './contexto';
import { BotonGuardar, FalloAlGuardar, GuardarFicha, QUE_PASO, type Guardado } from './Guardar';
import { Marca, Vacio } from './Piezas';

const DE_UNA_VEZ = 20;
type Vista = 'tuyas' | 'todas' | 'guardadas';
const VISTAS: [Vista, string][] = [
  ['tuyas', 'Para ti'],
  ['todas', 'Todas'],
  ['guardadas', 'Guardadas'],
];
/** Las direcciones son las de la web pública, sin la barra: `/licitaciones/x` se abre dentro como `licitaciones/x`. */
const dentro = (l: ResumenLicitacion) => rutaFicha(l).slice(1);
const EnZona = ({ a, children }: { a: string; children: ReactNode }) => <Ir a={a.slice(1)}>{children}</Ir>;

/** Contratos públicos dentro de la zona del proveedor. Sigue montada al abrir una ficha: al volver, el filtro sigue. */
export function Licitaciones({
  api,
  lista,
  perfil,
  ruta,
  guardado,
}: {
  api: ZonaApi;
  lista: ListaLicitaciones | null | 'fallo';
  perfil: PerfilProveedor | null;
  ruta?: string;
  guardado: Guardado;
}) {
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [elegida, setElegida] = useState<Vista | null>(null);
  const [cuantas, setCuantas] = useState(DE_UNA_VEZ);
  if (ruta) return <Una key={ruta} api={api} ruta={ruta} guardado={guardado} />;

  const titular = (
    <Titular ayuda="Contratos públicos de software, datos e IA de toda España. La oferta se presenta en la plataforma oficial, fuera de Landu, y manda siempre el anuncio.">
      Licitaciones
    </Titular>
  );
  if (!lista)
    return (
      <>
        {titular}
        <p role="status">Buscando licitaciones…</p>
      </>
    );
  if (lista === 'fallo')
    return (
      <>
        {titular}
        <p className="aviso mal" role="alert">
          No se han podido cargar. Vuelve a entrar en un momento.
        </p>
      </>
    );
  const ahora = new Date();
  const abiertas = siguenAbiertas(lista.abiertas, ahora);
  const tuyas = licitacionesPara(abiertas, perfil);
  const por = new Map(tuyas.map((x) => [x.l.ruta, x.por]));
  const vista = elegida ?? (tuyas.length ? 'tuyas' : 'todas');
  const guardadas = guardado.guardadas ?? [];
  const listas: Record<Vista, ResumenLicitacion[]> = {
    tuyas: tuyas.map((x) => x.l),
    todas: abiertas,
    // Al filtrar por plazo solo tienen sentido las que siguen abiertas.
    guardadas: guardadas.filter((g) => !filtro.dias || g.situacion === 'abierta').map((g) => g.licitacion),
  };
  const cuantasHay = { tuyas: tuyas.length, todas: abiertas.length, guardadas: guardadas.length };
  const base = listas[vista];
  const halladas = filtrar(base, filtro, ahora.toISOString());
  const cambiar = (f: Filtro) => {
    setFiltro(f);
    setCuantas(DE_UNA_VEZ);
  };
  return (
    <>
      {titular}
      {lista.comprobada && atrasada(lista.comprobada, ahora) ? (
        <p className="aviso">
          Sin noticias de la fuente oficial desde el {fechaLarga(diaMadrid(new Date(lista.comprobada)))}. Puede faltar
          alguna reciente.
        </p>
      ) : null}
      {lista.comprobada ? null : (
        <p className="aviso">Una selección hecha a mano: no son todas las que hay abiertas en España.</p>
      )}
      <div className="fila">
        <div className="elegir" role="group" aria-label="Cuáles ver">
          {VISTAS.map(([v, nombre]) => (
            <button
              key={v}
              type="button"
              aria-pressed={vista === v}
              onClick={() => {
                setElegida(v);
                setCuantas(DE_UNA_VEZ);
              }}
            >
              {nombre} {v === 'guardadas' && !guardado.guardadas ? null : <span>{cuantasHay[v]}</span>}
            </button>
          ))}
        </div>
        <Ir a="perfil">{perfil?.habilidades.length ? 'Cambiar lo que sé hacer' : 'Contar qué sé hacer'}</Ir>
      </div>
      <form role="search" className="buscar-licitacion" onSubmit={(e) => e.preventDefault()}>
        <div className="campo">
          <label htmlFor="lic-texto">Buscar</label>
          <input
            id="lic-texto"
            type="search"
            maxLength={80}
            value={filtro.texto}
            onChange={(e) => cambiar({ ...filtro, texto: e.target.value })}
          />
        </div>
        {filtrosDe(abiertas).map(([clave, etiqueta, valores]) => (
          <div className="campo" key={clave}>
            <label htmlFor={`lic-${clave}`}>{etiqueta}</label>
            <select
              id={`lic-${clave}`}
              value={filtro[clave]}
              onChange={(e) => cambiar({ ...filtro, [clave]: e.target.value })}
            >
              {valores.map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        ))}
      </form>
      <p role="status" className="solo-lector">
        {cuantos(halladas.length, 'licitación', 'licitaciones')}
      </p>
      <FalloAlGuardar guardado={guardado} />
      {halladas.length ? (
        <ul className="lista">
          {halladas.slice(0, cuantas).map((l) => (
            <Fila key={l.ruta} l={l} por={por.get(l.ruta) ?? []} ahora={ahora} guardado={guardado} />
          ))}
        </ul>
      ) : (
        <Vacio>
          {vista === 'guardadas' && !guardado.guardadas ? (
            guardado.sinLeer ? (
              <>
                No se han podido cargar.{' '}
                <button type="button" className="enlace" onClick={guardado.leer}>
                  Probar otra vez
                </button>
              </>
            ) : (
              'Buscando tus guardadas…'
            )
          ) : vista === 'guardadas' && !guardadas.length ? (
            <>
              Guarda las que te interesen con el marcador que hay junto a cada una.{' '}
              {guardado.porCorreo
                ? 'Te avisamos por correo antes de que cierren.'
                : 'Las verás en «Inicio» la última semana.'}
            </>
          ) : vista === 'tuyas' && !tuyas.length ? (
            <>
              Con <Ir a="perfil">lo que sabes hacer</Ir> te enseñamos aquí las que tienen que ver contigo.
            </>
          ) : (
            <>
              Ninguna cumple todo eso.{' '}
              <button type="button" className="enlace" onClick={() => cambiar(SIN_FILTRO)}>
                Quitar los filtros
              </button>
            </>
          )}
        </Vacio>
      )}
      {halladas.length > cuantas ? (
        <div className="botones">
          <button type="button" className="boton suave" onClick={() => setCuantas(cuantas + DE_UNA_VEZ)}>
            Ver {Math.min(DE_UNA_VEZ, halladas.length - cuantas)} más
          </button>
        </div>
      ) : null}
      <p className="nota-pie">
        {lista.comprobada ? `Comprobadas el ${fechaLarga(diaMadrid(new Date(lista.comprobada)))}. ` : ''}
        Fuente: Ministerio de Hacienda, Plataforma de Contratación del Sector Público.
      </p>
    </>
  );
}

function Fila({ l, por, ahora, guardado }: { l: ResumenLicitacion; por: string[]; ahora: Date; guardado: Guardado }) {
  const situacion = guardado.de(l.ruta)?.situacion ?? 'abierta';
  const abierta = situacion === 'abierta' && new Date(l.cierra) > ahora;
  return (
    <li className="con-guardar">
      <Ir a={dentro(l)} className="una-licitacion">
        <span>
          <b>{l.titulo}</b>
          <span>
            {punto(l.organismo)} {l.zona}
          </span>
          <span className="fichas-licitacion">
            {l.encaja ? <Marca tono="bien">Explicada por Landu</Marca> : null}
            <Marca tono="neutro">{l.tecnologia}</Marca>
            {por.length ? <span>Por: {por.join(', ')}</span> : null}
          </span>
        </span>
        <span className="cuanto">
          <b>{l.importe === null ? 'Sin importe' : euros(l.importe)}</b>
          {abierta ? (
            <>
              <Marca tono={cierraPronto(l.cierra, ahora) ? 'ojo' : 'neutro'}>
                {quedan(l.cierra, ahora.toISOString())}
              </Marca>
              <small>Hasta el {plazo(l.cierra)}</small>
            </>
          ) : (
            <Marca tono="neutro">{QUE_PASO[situacion]}</Marca>
          )}
        </span>
      </Ir>
      <BotonGuardar l={l} guardado={guardado} />
    </li>
  );
}

function Una({ api, ruta, guardado }: { api: ZonaApi; ruta: string; guardado: Guardado }) {
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [fallo, setFallo] = useState('');
  useEffect(() => {
    api
      .licitacion(ruta)
      .then(setFicha, (e: unknown) =>
        setFallo(
          e instanceof ErrorZona && e.estado === 404
            ? 'Esta licitación no existe.'
            : 'No se ha podido abrir. Vuelve a entrar en un momento.',
        ),
      );
  }, [api, ruta]);
  const migas = (
    <nav aria-label="Dónde estás">
      <Ir a="licitaciones">Todas las licitaciones</Ir>
    </nav>
  );
  if (!ficha)
    return (
      <>
        {migas}
        {fallo ? (
          <p className="aviso mal" role="alert">
            {fallo}
          </p>
        ) : (
          <p role="status">Abriendo la licitación…</p>
        )}
      </>
    );
  return (
    <article className="licitacion">
      <FichaLicitacion
        ficha={ficha}
        ahora={new Date()}
        migas={migas}
        acciones={<GuardarFicha l={ficha.licitacion} guardado={guardado} />}
        Enlace={EnZona}
      />
    </article>
  );
}

/** En «Inicio», las tres primeras de las que tienen que ver con lo que sabe hacer. */
export function LicitacionesParaTi({
  lista,
  perfil,
  guardado,
}: {
  lista: ListaLicitaciones | null | 'fallo';
  perfil: PerfilProveedor | null;
  guardado: Guardado;
}) {
  if (!lista || lista === 'fallo') return null;
  const ahora = new Date();
  const tuyas = licitacionesPara(siguenAbiertas(lista.abiertas, ahora), perfil);
  if (!tuyas.length) return null;
  return (
    <section aria-label="Licitaciones para ti">
      <div className="fila">
        <h2>Licitaciones para ti</h2>
        <Ir a="licitaciones">Ver las {tuyas.length}</Ir>
      </div>
      <FalloAlGuardar guardado={guardado} />
      <ul className="lista">
        {tuyas.slice(0, 3).map(({ l, por }) => (
          <Fila key={l.ruta} l={l} por={por} ahora={ahora} guardado={guardado} />
        ))}
      </ul>
    </section>
  );
}
