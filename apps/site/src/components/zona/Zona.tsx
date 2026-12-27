'use client';

import type { Borrador, InicioZona, Yo } from '@landu/contracts';
import type { Parte } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RUTAS } from '@/lib/rutas';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { TOP } from '@/lib/zona-textos';
import { LanduLogo } from '../LanduLogo';
import { Asistente, olvidarCharlas } from './Asistente';
import { Ayudas } from './Ayudas';
import { ConectarIA } from './ConectarIA';
import { Ir, NavegacionCtx } from './contexto';
import { Equipo } from './Equipo';
import { Ideas } from './Ideas';
import { Inicio } from './Inicio';
import { Pagos } from './Pagos';
import { PedirEnlace } from './PedirEnlace';
import { Icono, type NombreIcono } from './Piezas';
import { Proyecto } from './Proyecto';
import { Proyectos } from './Proyectos';
import { Reputacion } from './Reputacion';
import { olvidarPruebas } from './Prueba';
import { Reto } from './Reto';
import { Retos } from './Retos';

const MENU: Record<Parte, [ruta: string, nombre: string, icono: NombreIcono][]> = {
  cliente: [
    ['', 'Inicio', 'casa'],
    ['ideas', 'Ideas', 'bombilla'],
    ['retos', 'Retos', 'brujula'],
    ['proyectos', 'Proyectos', 'carpeta'],
    ['pagos', 'Pagos', 'recibo'],
    ['ayudas', 'Ayudas', 'manos'],
    ['perfil', 'Mi perfil', 'estrella'],
  ],
  proveedor: [
    ['', 'Inicio', 'casa'],
    ['retos', 'Retos', 'brujula'],
    ['proyectos', 'Proyectos', 'carpeta'],
    ['pagos', 'Cobros', 'recibo'],
    ['perfil', 'Reputación', 'estrella'],
  ],
};
/** Quien solo propone ideas no tiene más pantallas que la suya. */
const MENU_EQUIPO: (typeof MENU)[Parte] = [['ideas', 'Tus ideas', 'bombilla']];
const menuDe = (yo: Yo) => (yo.papel === 'equipo' ? MENU_EQUIPO : MENU[yo.parte]);
const TOP_VISTO = 'landu-top-visto';

/** Dice si ha pasado a ser Top Landu desde la última visita en este navegador. */
function esTopNuevo(d: InicioZona): boolean {
  try {
    const clave = `${TOP_VISTO}-${d.yo.empresaId}`;
    const antes = localStorage.getItem(clave);
    localStorage.setItem(clave, d.reputacion.top ? 'si' : 'no');
    return antes === 'no' && d.reputacion.top;
  } catch {
    return false;
  }
}

export function Zona({
  api,
  ruta,
  ir,
  href = (r) => `/zona/${r}`,
}: {
  api: ZonaApi;
  ruta: string;
  ir: (ruta: string) => void;
  href?: (ruta: string) => string;
}) {
  const [datos, setDatos] = useState<InicioZona | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'fuera' | 'error' | 'bien'>('cargando');
  const [noSale, setNoSale] = useState(false);
  const [subida, setSubida] = useState(false);
  const [conAsistente, setConAsistente] = useState(false);
  /** Cambia cuando algo se ha enviado desde el asistente: la pantalla abierta vuelve a pedir sus datos. */
  const [recarga, setRecarga] = useState(0);
  const [propuesta, setPropuesta] = useState<Extract<Borrador, { tipo: 'propuesta' }> | null>(null);
  const [encargo, setEncargo] = useState<string | null>(null);
  const [semilla, setSemilla] = useState('');
  const cabeza = useRef<HTMLElement>(null);
  const primera = useRef(true);

  const cargar = useCallback(async () => {
    try {
      const d = await api.inicio();
      setDatos(d);
      setEstado('bien');
      if (esTopNuevo(d)) setSubida(true);
    } catch (e) {
      const fuera = e instanceof ErrorZona && e.estado === 401;
      if (fuera) olvidarCharlas();
      setEstado(fuera ? 'fuera' : 'error');
    }
  }, [api]);

  // Donde cabe al lado, el asistente ya está abierto. Si la persona lo cierra, sigue cerrado al moverse por la zona.
  useEffect(() => setConAsistente(window.matchMedia('(min-width: 1400px)').matches), []);
  const [abierta = '', proyectoId, pestana] = ruta.split('/');
  const seccion = datos?.yo.papel === 'equipo' && !abierta ? 'ideas' : abierta;
  useEffect(() => void cargar(), [cargar, seccion, proyectoId]);
  // Al cambiar de pantalla, el lector y el teclado siguen desde el contenido nuevo.
  useEffect(() => {
    if (primera.current) primera.current = false;
    else {
      window.scrollTo(0, 0);
      cabeza.current?.focus({ preventScroll: true });
    }
  }, [seccion, proyectoId]);

  if (estado === 'fuera')
    return (
      <Mensaje titulo="Entra con tu enlace">
        <p>No hay ninguna sesión abierta en este navegador. Escribe tu correo y te enviamos un enlace para entrar.</p>
        <PedirEnlace api={api} />
      </Mensaje>
    );
  if (estado === 'error' && !datos)
    return (
      <Mensaje titulo="No hemos podido abrir tu zona">
        <button type="button" className="boton" onClick={() => void cargar()}>
          Probar otra vez
        </button>
      </Mensaje>
    );
  if (!datos)
    return (
      <main className="zona-mensaje" aria-busy="true">
        <p role="status">Abriendo tu zona…</p>
      </main>
    );

  const { yo } = datos;
  const pendientes = datos.tareas.length + datos.tareasRetos.length;
  const pedir = (texto: string) => {
    setEncargo(texto);
    setConAsistente(true);
  };
  /** De una frase al reto escrito. Sin asistente, al formulario con esa frase puesta. */
  const contar = (texto: string) => {
    if (datos.asistente) return pedir(`Quiero proponer un reto: ${texto}`);
    setSemilla(texto);
    ir('ideas/nueva');
  };
  const salir = async () => {
    try {
      await api.salir();
    } catch {
      setNoSale(true);
      return;
    }
    setNoSale(false);
    olvidarCharlas();
    olvidarPruebas();
    setDatos(null);
    setEstado('fuera');
  };

  return (
    <NavegacionCtx.Provider value={{ href, ir }}>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <div className="zona">
        <header className="zona-lado">
          <a href={RUTAS.inicio} aria-label="Landu, web">
            <LanduLogo size="sm" tone="dark" />
          </a>
          <nav aria-label="Tu zona">
            {menuDe(yo).map(([r, nombre, icono]) => (
              <Ir key={r} a={r} actual={seccion === r}>
                <Icono de={icono} />
                {nombre}
                {r === '' && pendientes ? (
                  <span className="globo">
                    {pendientes}
                    <span className="solo-lector"> pendientes</span>
                  </span>
                ) : null}
                {r === 'ideas' && datos.ideasPorDecidir ? (
                  <span className="globo">
                    {datos.ideasPorDecidir}
                    <span className="solo-lector"> por decidir</span>
                  </span>
                ) : null}
              </Ir>
            ))}
            {yo.parte === 'proveedor' ? (
              <a href={RUTAS.licitaciones}>
                <Icono de="columnas" />
                Licitaciones
              </a>
            ) : null}
          </nav>
          <div className="zona-yo">
            <b>{yo.empresa}</b>
            <span>{yo.persona}</span>
            <button type="button" className="enlace" onClick={() => void salir()}>
              Salir
            </button>
          </div>
        </header>
        <main id="contenido" ref={cabeza} tabIndex={-1}>
          {noSale ? (
            <p className="aviso mal" role="alert">
              No se ha podido cerrar la sesión y sigues dentro. Vuelve a pulsar «Salir».
            </p>
          ) : null}
          {subida ? (
            <div className="subida" role="status">
              <b>¡Ya eres {TOP}!</b>
              <span>Has cumplido todo lo que hace falta y los demás ya lo ven.</span>
              <Ir a="perfil">Ver mi reputación</Ir>
              <button type="button" className="enlace" onClick={() => setSubida(false)}>
                Cerrar
              </button>
            </div>
          ) : null}
          {seccion === '' ? <Inicio datos={datos} contar={contar} /> : null}
          {seccion === 'ideas' && yo.parte === 'cliente' && proyectoId === 'equipo' && yo.papel === 'responsable' ? (
            <Equipo api={api} />
          ) : null}
          {seccion === 'ideas' && proyectoId === 'conectar' && datos.conexion ? (
            <ConectarIA api={api} direccion={datos.conexion} manda={yo.papel === 'responsable'} />
          ) : null}
          {seccion === 'ideas' && yo.parte === 'cliente' && !['equipo', 'conectar'].includes(proyectoId ?? '') ? (
            <Ideas
              api={api}
              datos={datos}
              id={proyectoId}
              semilla={semilla}
              recarga={recarga}
              ir={ir}
              alCambiar={() => {
                setSemilla('');
                void cargar();
              }}
              contar={contar}
              pedir={datos.asistente ? pedir : null}
            />
          ) : null}
          {seccion === 'retos' && !proyectoId ? (
            <Retos datos={datos} api={api} alCambiar={() => void cargar()} />
          ) : null}
          {seccion === 'retos' && proyectoId ? (
            <Reto
              key={proyectoId}
              api={api}
              id={proyectoId}
              parte={yo.parte}
              ir={ir}
              alCambiar={cargar}
              recarga={recarga}
              preparada={propuesta?.retoId === proyectoId ? propuesta : null}
              alUsarla={() => setPropuesta(null)}
              asistente={datos.asistente}
              yo={yo}
            />
          ) : null}
          {seccion === 'ayudas' && yo.parte === 'cliente' ? <Ayudas /> : null}
          {seccion === 'proyectos' && !proyectoId ? <Proyectos proyectos={datos.proyectos} parte={yo.parte} /> : null}
          {seccion === 'proyectos' && proyectoId ? (
            <Proyecto
              key={proyectoId}
              api={api}
              id={proyectoId}
              parte={yo.parte}
              pestana={pestana}
              alCambiar={cargar}
              recarga={recarga}
            />
          ) : null}
          {seccion === 'pagos' ? <Pagos api={api} parte={yo.parte} /> : null}
          {seccion === 'perfil' ? <Reputacion api={api} datos={datos} /> : null}
          {menuDe(yo).every(([r]) => r !== seccion) ? (
            <>
              <h1>Esta página no existe</h1>
              <p>
                <Ir a="">Volver al inicio</Ir>
              </p>
            </>
          ) : null}
        </main>
        {datos.asistente ? (
          <Asistente
            key={yo.empresaId + (yo.personaId ?? yo.persona)}
            api={api}
            datos={datos}
            ruta={ruta}
            oculto={!conAsistente}
            mostrar={setConAsistente}
            alCambiar={() => {
              setRecarga((n) => n + 1);
              void cargar();
            }}
            encargo={encargo}
            alEncargar={() => setEncargo(null)}
            abrirIdea={(id) => {
              ir(`ideas/${id}`);
              if (window.matchMedia('(max-width: 1100px)').matches) setConAsistente(false);
            }}
            usarPropuesta={(b) => {
              setPropuesta(b);
              ir(`retos/${b.retoId}`);
              // En pantallas estrechas tapa el formulario.
              if (window.matchMedia('(max-width: 1100px)').matches) setConAsistente(false);
            }}
          />
        ) : null}
      </div>
    </NavegacionCtx.Provider>
  );
}

function Mensaje({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="zona-mensaje">
      <LanduLogo />
      <h1>{titulo}</h1>
      <div>{children}</div>
    </main>
  );
}
