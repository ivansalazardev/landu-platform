'use client';

import type { InicioZona } from '@landu/contracts';
import { NIVELES, type Parte } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RUTAS } from '@/lib/rutas';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { LanduLogo } from '../LanduLogo';
import { Ayudas } from './Ayudas';
import { Ir, NavegacionCtx } from './contexto';
import { Inicio } from './Inicio';
import { Pagos } from './Pagos';
import { PedirEnlace } from './PedirEnlace';
import { Icono, type NombreIcono } from './Piezas';
import { Proyecto } from './Proyecto';
import { Proyectos } from './Proyectos';
import { Reputacion } from './Reputacion';
import { Reto } from './Reto';
import { Retos } from './Retos';

const MENU: Record<Parte, [ruta: string, nombre: string, icono: NombreIcono][]> = {
  cliente: [
    ['', 'Inicio', 'casa'],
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
const NIVEL_VISTO = 'landu-nivel-visto';

/** Dice si se ha subido de nivel desde la última visita en este navegador. */
function haSubido(d: InicioZona): boolean {
  try {
    const clave = `${NIVEL_VISTO}-${d.yo.empresaId}`;
    const ahora = NIVELES.indexOf(d.reputacion.nivel);
    const antes = localStorage.getItem(clave);
    localStorage.setItem(clave, String(ahora));
    return antes !== null && ahora > Number(antes);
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
  const cabeza = useRef<HTMLElement>(null);
  const primera = useRef(true);

  const cargar = useCallback(async () => {
    try {
      const d = await api.inicio();
      setDatos(d);
      setEstado('bien');
      if (haSubido(d)) setSubida(true);
    } catch (e) {
      setEstado(e instanceof ErrorZona && e.estado === 401 ? 'fuera' : 'error');
    }
  }, [api]);

  const [seccion = '', proyectoId, pestana] = ruta.split('/');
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
  const salir = async () => {
    try {
      await api.salir();
    } catch {
      setNoSale(true);
      return;
    }
    setNoSale(false);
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
            {MENU[yo.parte].map(([r, nombre, icono]) => (
              <Ir key={r} a={r} actual={seccion === r}>
                <Icono de={icono} />
                {nombre}
                {r === '' && pendientes ? (
                  <span className="globo">
                    {pendientes}
                    <span className="solo-lector"> pendientes</span>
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
              <b>¡Has subido de nivel!</b>
              <span>Todo lo que has cumplido este año ya se nota.</span>
              <Ir a="perfil">Ver qué ha cambiado</Ir>
              <button type="button" className="enlace" onClick={() => setSubida(false)}>
                Cerrar
              </button>
            </div>
          ) : null}
          {seccion === '' ? <Inicio datos={datos} /> : null}
          {seccion === 'retos' && !proyectoId ? <Retos datos={datos} api={api} /> : null}
          {seccion === 'retos' && proyectoId ? (
            <Reto key={proyectoId} api={api} id={proyectoId} parte={yo.parte} ir={ir} alCambiar={cargar} />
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
            />
          ) : null}
          {seccion === 'pagos' ? <Pagos api={api} parte={yo.parte} /> : null}
          {seccion === 'perfil' ? <Reputacion api={api} datos={datos} /> : null}
          {MENU[yo.parte].every(([r]) => r !== seccion) ? (
            <>
              <h1>Esta página no existe</h1>
              <p>
                <Ir a="">Volver al inicio</Ir>
              </p>
            </>
          ) : null}
        </main>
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
