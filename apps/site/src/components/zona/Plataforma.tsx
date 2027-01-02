'use client';

import type { AltaAcceso, AltaEmpresa, PlataformaPanel } from '@landu/contracts';
import { type AccionLandu, type Incidencia, type Parte, type Proyecto } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorApi } from '@/lib/panel-api';
import { RUTAS } from '@/lib/rutas';
import { plataformaApi, type PlataformaApi } from '@/lib/plataforma-api';
import { cuantos, dinero, fecha, fechaHora, PARTE, resumenPerfil, TIPO } from '@/lib/zona-textos';
import { Entrada } from '../PanelEntrada';
import { EnviarTexto } from './EnviarTexto';
import { Menu } from './Menu';
import { menuLandu } from './menu-landu';
import { NuevoProyecto } from './NuevoProyecto';
import { PanelRetos } from './PanelRetos';
import { Fama, Marca, Vacio } from './Piezas';

const enMediacion = (i: Incidencia) => i.estado === 'mediacion' || i.estado === 'propuesta';
const SESION = 'landu-panel-sesion';

function descargar(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido);
  Object.assign(document.createElement('a'), { href: url, download: nombre }).click();
  // Si se suelta en el acto, algún navegador cancela la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Lo que hace Landu: llevar los retos, mediar y dar de alta empresas, accesos y proyectos. */
export function Plataforma({
  api = plataformaApi,
  sesionInicial = '',
}: {
  api?: PlataformaApi;
  sesionInicial?: string;
}) {
  const [sesion, setSesion] = useState(sesionInicial);
  const [datos, setDatos] = useState<PlataformaPanel | null>(null);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [seccion, setSeccion] = useState('retos');

  useEffect(() => {
    try {
      setSesion((s) => s || sessionStorage.getItem(SESION) || '');
    } catch {
      // Sin almacenamiento hay que volver a entrar al recargar.
    }
  }, []);

  const fallo = useCallback((e: unknown) => {
    const estado = e instanceof ErrorApi ? e.estado : 0;
    if (estado === 401) {
      setSesion('');
      setDatos(null);
      setAviso('La sesión ha caducado. Vuelve a entrar.');
    } else
      setAviso(
        (e instanceof ErrorApi && e.motivo) ||
          (estado === 409
            ? 'Ha cambiado mientras lo mirabas. Aquí tienes lo último.'
            : estado === 400
              ? 'Hay algún dato que no es válido. Revísalo.'
              : 'No se ha podido completar. Prueba otra vez en un momento.'),
      );
  }, []);

  const cargar = useCallback(async () => {
    try {
      setDatos(await api.ver(sesion));
    } catch (e) {
      fallo(e);
    }
  }, [api, sesion, fallo]);
  useEffect(() => {
    if (sesion) void cargar();
  }, [sesion, cargar]);

  // Se marca en el menú el apartado que se está leyendo. El que se acaba de elegir sigue marcado hasta que la persona
  // se mueva por su cuenta: puede ser corto, o estar al final y no llegar arriba.
  const elegido = useRef(false);
  const irA = useCallback((id: string) => {
    const destino = document.getElementById(id);
    if (!destino) return false;
    elegido.current = true;
    setSeccion(id);
    destino.scrollIntoView();
    destino.focus({ preventScroll: true });
    return true;
  }, []);
  const listo = datos !== null;
  useEffect(() => {
    if (!listo) return;
    const mirar = () => {
      if (elegido.current) return;
      const pasadas = [...document.querySelectorAll('main > section[id]')].filter(
        (s) => s.getBoundingClientRect().top < 160,
      );
      setSeccion(pasadas.at(-1)?.id ?? 'retos');
    };
    const suelta = () => {
      elegido.current = false;
    };
    const gestos = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
    window.addEventListener('scroll', mirar, { passive: true });
    gestos.forEach((g) => window.addEventListener(g, suelta, { passive: true }));
    irA(location.hash.slice(1));
    return () => {
      window.removeEventListener('scroll', mirar);
      gestos.forEach((g) => window.removeEventListener(g, suelta));
    };
  }, [listo, irA]);

  async function hacer(accion: () => Promise<unknown>): Promise<boolean> {
    setOcupado(true);
    setAviso('');
    try {
      await accion();
      await cargar();
      return true;
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 409) await cargar();
      fallo(e);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function entrar(clave: string) {
    try {
      const nueva = await api.entrar(clave);
      try {
        sessionStorage.setItem(SESION, nueva);
      } catch {
        // Sirve para esta visita.
      }
      setAviso('');
      setSesion(nueva);
    } catch (e) {
      setAviso(
        e instanceof ErrorApi && e.estado === 401
          ? 'Esa clave no es correcta.'
          : 'No se ha podido entrar. Prueba otra vez en unos minutos.',
      );
    }
  }
  const salir = () => {
    try {
      sessionStorage.removeItem(SESION);
    } catch {
      // Nada que limpiar.
    }
    setAviso('');
    setDatos(null);
    setSesion('');
  };
  if (!sesion) return <Entrada entrar={entrar} aviso={aviso} />;

  return (
    <div className="zona con-menu">
      <Menu
        nombre="Landu"
        inicio={RUTAS.inicio}
        {...menuLandu({
          actual: seccion,
          avisos: datos
            ? {
                retos: datos.entrantes.length,
                mediaciones: datos.mediaciones.length,
                altas: datos.solicitudes.length,
              }
            : { altas: 0 },
          alPulsar: (id, e) => {
            if (irA(id)) e.preventDefault();
          },
        })}
        cuenta={{ titulo: 'Equipo de Landu', salir }}
      />
      <main>
        <h1>Plataforma</h1>
        {aviso ? (
          <p className="aviso mal" role="alert">
            {aviso}
          </p>
        ) : null}
        {datos ? (
          <>
            <PanelRetos
              datos={datos}
              ocupado={ocupado}
              crear={(alta) => hacer(() => api.crearReto(sesion, alta))}
              actuar={(id, a) => hacer(() => api.actuarReto(sesion, id, a))}
              archivos={{
                abrir: (a) => hacer(async () => descargar(await api.abrirArchivo(sesion, a.id), a.nombre)),
                compartir: (id, nombre) => hacer(() => api.compartir(sesion, id, nombre)),
              }}
            />
            {datos.solicitudes.length ? (
              <section id="altas" tabIndex={-1} aria-label="Por admitir">
                <h2>Por admitir</h2>
                {datos.solicitudes.map((s) => (
                  <article key={s.id} className="caso" aria-label={s.empresa}>
                    <span className="fila">
                      <b className="titulo">{s.empresa}</b>
                      <span>{fecha(s.recibidaAt)}</span>
                    </span>
                    <p>
                      {s.persona}, {s.correo}
                      {s.web ? `, ${s.web}` : ''}. {s.perfil ? `${resumenPerfil(s.perfil)}.` : ''}
                    </p>
                    {s.registrada ? (
                      <p>
                        {s.parte === 'cliente'
                          ? 'Cliente. Se ha registrado solo: cuenta sus retos, pero no invita a su equipo.'
                          : 'Proveedor. Se ha registrado solo: ya entra, pero sin ver retos.'}
                        {s.parte === 'proveedor' && !s.perfil ? ' Todavía no ha completado su perfil.' : ''}
                      </p>
                    ) : (
                      <p className="con-saltos">{s.especialidad}</p>
                    )}
                    <div className="botones">
                      <button
                        type="button"
                        className="boton"
                        disabled={ocupado}
                        onClick={() => void hacer(() => api.resolverAlta(sesion, s.id, true))}
                      >
                        {s.registrada ? 'Admitir' : 'Darle acceso'}
                      </button>
                      <button
                        type="button"
                        className="boton suave"
                        disabled={ocupado}
                        onClick={() => void hacer(() => api.resolverAlta(sesion, s.id, false))}
                      >
                        Rechazar
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            ) : null}
            {datos.cancelaciones.length ? (
              <section aria-label="Peticiones de cancelar">
                <h2>Peticiones de cancelar</h2>
                {datos.cancelaciones.map((p) => (
                  <article key={p.id} className="caso" aria-label={p.titulo}>
                    <b className="titulo">{p.titulo}</b>
                    <p>
                      La pidió {p[p.cancelacion!.de].nombre} el {fecha(p.cancelacion!.at)}: {p.cancelacion!.motivo}
                    </p>
                    <p className="nota-pie">Tiene que contestar la otra parte. Decide tú solo si no hay acuerdo.</p>
                    <div className="botones">
                      {([true, false] as const).map((acepta) => (
                        <button
                          key={String(acepta)}
                          type="button"
                          className="boton suave"
                          disabled={ocupado}
                          onClick={() =>
                            void hacer(() =>
                              api.actuar(sesion, p.id, p.version, { tipo: 'contestar_cancelacion', acepta }),
                            )
                          }
                        >
                          {acepta ? 'Cancelar el proyecto' : 'Mantener el proyecto'}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </section>
            ) : null}
            <section id="mediaciones" tabIndex={-1} aria-label="Mediaciones">
              <h2>Mediaciones</h2>
              {datos.mediaciones.length ? (
                datos.mediaciones.flatMap((p) =>
                  p.incidencias
                    .filter(enMediacion)
                    .map((i) => (
                      <Mediacion
                        key={i.id}
                        p={p}
                        i={i}
                        ocupado={ocupado}
                        hacer={(a) => hacer(() => api.actuar(sesion, p.id, p.version, a))}
                      />
                    )),
                )
              ) : (
                <Vacio>Nadie ha pedido que medie Landu.</Vacio>
              )}
            </section>
            <section id="proyectos" tabIndex={-1} aria-label="Proyectos">
              <h2>Proyectos</h2>
              {datos.proyectos.length ? (
                <ul className="lista tabla">
                  {datos.proyectos.map((p) => (
                    <li key={p.id} className="fila">
                      <span>
                        <b>{p.titulo}</b>
                        <span>
                          {p.cliente} y {p.con}
                        </span>
                      </span>
                      <span>
                        {p.estado === 'por_aceptar'
                          ? 'Sin aceptar'
                          : p.estado === 'cancelado'
                            ? 'Cancelado'
                            : `${p.aprobadas} de ${cuantos(p.entregas, 'entrega', 'entregas')}`}
                      </span>
                      <span>{dinero(p.totalCent)}</span>
                      {p.incidenciasAbiertas ? (
                        <Marca tono="mal">{cuantos(p.incidenciasAbiertas, 'incidencia', 'incidencias')}</Marca>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <Vacio>Todavía no hay proyectos.</Vacio>
              )}
              <NuevoProyecto
                empresas={datos.empresas}
                ocupado={ocupado}
                crear={(alta) => hacer(() => api.crearProyecto(sesion, alta))}
              />
            </section>
            <section id="empresas" tabIndex={-1} aria-label="Empresas">
              <h2>Empresas</h2>
              {datos.hayCorreo ? null : (
                <p className="aviso">
                  El correo no está configurado: no salen avisos y los enlaces de acceso hay que copiarlos a mano.
                </p>
              )}
              <ul className="lista tabla">
                {datos.empresas.map((e) => (
                  <li key={e.id}>
                    <div className="fila">
                      <span>
                        <b>{e.nombre}</b>
                        <span>
                          {PARTE[e.parte]}.{' '}
                          {e.personas.length ? `Han entrado: ${e.personas.join(', ')}` : 'Nadie ha entrado aún'}
                          {e.correos.length ? `. Correos: ${e.correos.join(', ')}` : ''}
                          {e.perfil ? `. ${resumenPerfil(e.perfil)}` : ''}
                        </span>
                      </span>
                      <Fama de={e.reputacion} />
                    </div>
                    <Acceso crear={(acceso) => api.crearAcceso(sesion, e.id, acceso)} alFallar={fallo} />
                  </li>
                ))}
              </ul>
              <NuevaEmpresa ocupado={ocupado} crear={(alta) => hacer(() => api.crearEmpresa(sesion, alta))} />
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}

function Mediacion({
  p,
  i,
  hacer,
  ocupado,
}: {
  p: Proyecto;
  i: Incidencia;
  hacer: (a: AccionLandu) => Promise<boolean>;
  ocupado: boolean;
}) {
  const [cerrando, setCerrando] = useState(false);
  const [responsable, setResponsable] = useState<Parte | ''>('');
  const propuesta = i.estado === 'propuesta';
  return (
    <article className="caso" aria-label={TIPO[i.tipo]}>
      <span className="fila">
        <b className="titulo">{TIPO[i.tipo]}</b>
        <span>Abierta el {fecha(i.abiertaAt)}</span>
      </span>
      <p>
        {p.titulo}: {p.cliente.nombre} (cliente) y {p.proveedor.nombre} (proveedor)
      </p>
      <ol className="charla">
        {p.mensajes
          .filter((m) => m.incidenciaId === i.id)
          .map((m) => (
            <li key={m.id} className={m.de === 'landu' ? 'mio' : ''}>
              <span>
                {m.persona}, {PARTE[m.de].toLowerCase()}. {fechaHora(m.at)}
              </span>
              <p>{m.texto}</p>
            </li>
          ))}
      </ol>
      {propuesta ? (
        <p className="aviso">
          Has propuesto: {i.medida} Falta que lo acepte{' '}
          {(['cliente', 'proveedor'] as const)
            .filter((x) => !i.acepta[x])
            .map((x) => p[x].nombre)
            .join(' y ')}
          .
        </p>
      ) : null}
      {cerrando ? (
        <>
          <div className="campo">
            <label htmlFor={`r${i.id}`}>A quién se le cuenta en su reputación</label>
            <select id={`r${i.id}`} value={responsable} onChange={(e) => setResponsable(e.target.value as Parte | '')}>
              <option value="">A ninguno de los dos</option>
              <option value="proveedor">Al proveedor</option>
              <option value="cliente">Al cliente</option>
            </select>
          </div>
          <EnviarTexto
            etiqueta="Por qué se cierra (lo leen los dos)"
            boton="Cerrar sin solución"
            ocupado={ocupado}
            enviar={(motivo) =>
              hacer({ tipo: 'cerrar_sin_acuerdo', incidenciaId: i.id, motivo, responsable: responsable || null })
            }
          />
        </>
      ) : propuesta ? null : (
        <EnviarTexto
          etiqueta="Salida que propones (tienen que aceptarla los dos)"
          boton="Proponer"
          maximo={1000}
          ocupado={ocupado}
          enviar={(medida) => hacer({ tipo: 'proponer', incidenciaId: i.id, medida })}
        />
      )}
      <button type="button" className="enlace" onClick={() => setCerrando((v) => !v)}>
        {cerrando ? 'Volver' : 'No hay acuerdo posible'}
      </button>
    </article>
  );
}

function Acceso({ crear, alFallar }: { crear: (a: AltaAcceso) => Promise<string>; alFallar: (e: unknown) => void }) {
  const [persona, setPersona] = useState('');
  const [correo, setCorreo] = useState('');
  const [enlace, setEnlace] = useState('');
  if (enlace)
    return (
      <p className="acceso">
        <span>Enlace para {persona}. Sirve una vez, caduca en 7 días y no se volverá a mostrar:</span>
        <input readOnly aria-label={`Enlace para ${persona}`} value={enlace} onFocus={(e) => e.target.select()} />
      </p>
    );
  return (
    <form
      className="acceso"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          setEnlace(`${location.origin}/entrar#${await crear({ persona, correo })}`);
        } catch (error) {
          alFallar(error);
        }
      }}
    >
      <input
        aria-label="Nombre de la persona que va a entrar"
        placeholder="Nombre de la persona"
        required
        minLength={2}
        maxLength={120}
        value={persona}
        onChange={(e) => setPersona(e.target.value)}
      />
      <input
        type="email"
        aria-label="Su correo, para avisos y para entrar"
        placeholder="Correo (opcional)"
        maxLength={200}
        value={correo}
        onChange={(e) => setCorreo(e.target.value)}
      />
      <button type="submit" className="enlace">
        Crear enlace de acceso
      </button>
    </form>
  );
}

function NuevaEmpresa({ crear, ocupado }: { crear: (a: AltaEmpresa) => Promise<boolean>; ocupado: boolean }) {
  const [nombre, setNombre] = useState('');
  const [parte, setParte] = useState<Parte>('cliente');
  return (
    <form
      className="par alta"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await crear({ nombre, parte })) setNombre('');
      }}
    >
      <div className="campo">
        <label htmlFor="empresa-nombre">Nueva empresa</label>
        <input
          id="empresa-nombre"
          required
          minLength={2}
          maxLength={160}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="empresa-parte">Es</label>
        <select id="empresa-parte" value={parte} onChange={(e) => setParte(e.target.value as Parte)}>
          <option value="cliente">Cliente</option>
          <option value="proveedor">Proveedor</option>
        </select>
      </div>
      <button type="submit" className="boton suave" disabled={ocupado}>
        Dar de alta
      </button>
    </form>
  );
}
