'use client';

import { useContext, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { LanduLogo, LanduMark } from '../LanduLogo';
import { NavegacionCtx } from './contexto';
import { Icono, type NombreIcono } from './Piezas';

export interface EntradaMenu {
  nombre: string;
  icono: NombreIcono;
  /** Pantalla de la zona: se abre sin recargar. */
  ruta?: string;
  /** Cualquier otra dirección. */
  href?: string;
  alPulsar?: (e: MouseEvent) => void;
  actual?: boolean;
  /** Cuántas cosas esperan y qué son, para quien lo oye. */
  aviso?: { cuantas: number; que: string };
}

const GUARDADO = 'landu-menu';
/** Lo último que eligió la persona. La primera vez, comprimido si la pantalla no es ancha. */
function comoEstaba(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const antes = localStorage.getItem(GUARDADO);
    if (antes) return antes === 'comprimido';
  } catch {
    // Sin almacenamiento, vale el tamaño de la pantalla.
  }
  return window.matchMedia('(max-width: 1180px)').matches;
}

const enEstaPestana = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter((p) => p !== p.toLowerCase())
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

/** Algo que se abre encima y se cierra con Escape, al pulsar fuera o al salir con el teclado. */
function useDesplegable<T extends HTMLElement>() {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<T>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('focusin', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('focusin', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);
  return { abierto, setAbierto, caja, boton };
}

/**
 * El menú de las zonas. En el ordenador va al lado y se comprime hasta dejar solo los iconos. En el móvil es una barra
 * abajo con lo principal, y el resto en «Más».
 */
export function Menu({
  nombre,
  inicio,
  principal,
  resto = [],
  cuenta,
  alSalir,
}: {
  nombre: string;
  /** Adónde lleva el logotipo. */
  inicio: string;
  principal: EntradaMenu[];
  resto?: EntradaMenu[];
  cuenta: { titulo: string; persona?: string; salir: () => void };
  /** Antes de ir a otra página desde aquí, incluido el logotipo: para guardar lo que esté a medias. */
  alSalir?: (href: string, e: MouseEvent) => void;
}) {
  const [comprimido, setComprimido] = useState(comoEstaba);
  const mas = useDesplegable<HTMLElement>();
  const yo = useDesplegable<HTMLDivElement>();
  const id = useId();
  const cambiar = () => {
    setComprimido(!comprimido);
    try {
      localStorage.setItem(GUARDADO, comprimido ? 'expandido' : 'comprimido');
    } catch {
      // Sirve para esta visita.
    }
  };
  const accion = comprimido ? 'Expandir el menú' : 'Comprimir el menú';

  return (
    <header className={comprimido ? 'menu comprimido' : 'menu'}>
      <div className="menu-cabeza">
        <a href={inicio} aria-label="Landu, web" onClick={(e) => enEstaPestana(e) && alSalir?.(inicio, e)}>
          <span className="menu-logo">
            <LanduLogo size="sm" />
          </span>
          <span className="menu-isotipo">
            <LanduMark size={28} tone="color" />
          </span>
        </a>
        <button
          type="button"
          className="menu-boton"
          aria-expanded={!comprimido}
          aria-controls={`${id}nav`}
          aria-label={accion}
          onClick={cambiar}
        >
          <Icono de="lateral" />
          <span className="menu-pista" aria-hidden="true">
            {accion}
          </span>
        </button>
      </div>

      <nav id={`${id}nav`} aria-label={nombre} ref={mas.caja}>
        <Grupo entradas={principal} alSalir={alSalir} alAbrir={() => mas.setAbierto(false)} />
        {resto.length ? (
          <>
            <div id={`${id}resto`} className={mas.abierto ? 'menu-resto abierto' : 'menu-resto'}>
              <Grupo entradas={resto} alSalir={alSalir} alAbrir={() => mas.setAbierto(false)} />
            </div>
            <button
              ref={mas.boton}
              type="button"
              className={resto.some((e) => e.actual) ? 'menu-mas actual' : 'menu-mas'}
              aria-expanded={mas.abierto}
              aria-controls={`${id}resto`}
              onClick={() => mas.setAbierto(!mas.abierto)}
            >
              <Icono de="puntos" />
              Más
              {resto.some((e) => e.aviso?.cuantas) ? (
                <span className="menu-punto">
                  <span className="solo-lector"> con avisos</span>
                </span>
              ) : null}
            </button>
          </>
        ) : null}
      </nav>

      <div className="menu-cuenta" ref={yo.caja}>
        <button
          ref={yo.boton}
          type="button"
          aria-expanded={yo.abierto}
          aria-controls={`${id}cuenta`}
          aria-label={`Tu cuenta: ${cuenta.titulo}`}
          onClick={() => yo.setAbierto(!yo.abierto)}
        >
          <span className="menu-cara" aria-hidden="true">
            {iniciales(cuenta.persona ?? cuenta.titulo)}
          </span>
          <span className="menu-quien">
            <b>{cuenta.titulo}</b>
            {cuenta.persona ? <span>{cuenta.persona}</span> : null}
          </span>
          <Icono de="abrir" />
        </button>
        <div id={`${id}cuenta`} className="menu-tarjeta" hidden={!yo.abierto}>
          <p>
            <b>{cuenta.titulo}</b>
            {cuenta.persona ? <span>{cuenta.persona}</span> : null}
          </p>
          <button
            type="button"
            onClick={() => {
              yo.setAbierto(false);
              cuenta.salir();
            }}
          >
            <Icono de="salir" />
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}

function Grupo({
  entradas,
  alAbrir,
  alSalir,
}: {
  entradas: EntradaMenu[];
  alAbrir: () => void;
  alSalir?: (href: string, e: MouseEvent) => void;
}) {
  const { href, ir } = useContext(NavegacionCtx);
  return (
    <ul>
      {entradas.map((e) => (
        <li key={e.nombre}>
          <a
            href={e.ruta === undefined ? e.href : href(e.ruta)}
            aria-current={e.actual ? 'page' : undefined}
            onClick={(ev) => {
              if (!enEstaPestana(ev)) return;
              alAbrir();
              e.alPulsar?.(ev);
              if (e.ruta === undefined) return alSalir?.(e.href ?? '', ev);
              ev.preventDefault();
              ir(e.ruta);
            }}
          >
            <Icono de={e.icono} />
            <Pista>{e.nombre}</Pista>
            {e.aviso?.cuantas ? (
              <span className="globo">
                {e.aviso.cuantas}
                <span className="solo-lector"> {e.aviso.que}</span>
              </span>
            ) : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
/** El nombre va al lado del icono. Con el menú comprimido, aparece al pasar por encima o llegar con el teclado. */
const Pista = ({ children }: { children: ReactNode }) => <span className="menu-pista">{children}</span>;
