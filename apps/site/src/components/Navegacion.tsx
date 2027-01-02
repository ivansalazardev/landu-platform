'use client';

import { useEffect, useRef, useState } from 'react';
import { RUTAS } from '@/lib/rutas';

/** En pantallas estrechas, «Iniciar sesión» queda siempre a la vista y el resto se abre con el botón de menú. */
export function Navegacion() {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    const fuera = (e: Event) => {
      const donde = e.target as Node;
      if (!menu.current?.contains(donde) && !boton.current?.contains(donde)) setAbierto(false);
    };
    document.addEventListener('keydown', tecla);
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('focusin', fuera);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('focusin', fuera);
    };
  }, [abierto]);

  return (
    <>
      <a className="sesion-movil" href={RUTAS.entrar}>
        Iniciar sesión
      </a>
      <button
        ref={boton}
        type="button"
        className="abrir-menu"
        aria-label="Menú"
        aria-expanded={abierto}
        aria-controls="menu"
        onClick={() => setAbierto(!abierto)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={abierto ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
        </svg>
      </button>
      {/* Al pulsar un enlace se cierra: «Contar mi reto» puede llevar a otra parte de la misma página. */}
      <nav
        ref={menu}
        id="menu"
        aria-label="Principal"
        className={abierto ? 'abierto' : undefined}
        onClick={(e) => (e.target as Element).closest('a') && setAbierto(false)}
      >
        <a href={RUTAS.ejemplo}>Hoja de ejemplo</a>
        <a href={RUTAS.licitaciones}>Licitaciones</a>
        <a href={RUTAS.proveedores}>Para proveedores</a>
        <a className="sesion" href={RUTAS.entrar}>
          Iniciar sesión
        </a>
        <a className="boton claro" href={RUTAS.calcular}>
          Contar mi reto
        </a>
      </nav>
    </>
  );
}
