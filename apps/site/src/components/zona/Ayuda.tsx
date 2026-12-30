import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useDesplegable } from './desplegable';

/**
 * Una explicación que solo ocupa sitio cuando se pide: al pasar el ratón, al tocar o con el teclado. Lo que hace falta
 * saber para decidir (dinero, pasos sin vuelta atrás, quién lo va a ver) no va aquí: se deja a la vista.
 */
export function Ayuda({ sobre, children }: { sobre: string; children: ReactNode }) {
  const { abierto, setAbierto, caja, boton } = useDesplegable<HTMLSpanElement>();
  const globo = useRef<HTMLSpanElement>(null);
  const [mover, setMover] = useState(0);
  const conRaton = useRef(false);
  // Se abre hacia la derecha; si no cabe en la página, se corre lo justo.
  useLayoutEffect(() => {
    if (!abierto || !globo.current || !caja.current) return;
    const limite = (globo.current.closest('main') ?? document.body).getBoundingClientRect().right - 12;
    const fin = caja.current.getBoundingClientRect().left + globo.current.offsetWidth;
    setMover(Math.min(0, limite - fin));
  }, [abierto, caja]);
  return (
    <span
      className="explica"
      ref={caja}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        conRaton.current = true;
        setAbierto(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        conRaton.current = false;
        setAbierto(false);
      }}
    >
      <button
        ref={boton}
        type="button"
        aria-label={`Ayuda: ${sobre}`}
        aria-expanded={abierto}
        // Con el ratón encima ya está abierta: pulsar no la cierra.
        onClick={(e) => setAbierto((conRaton.current && e.detail > 0) || !abierto)}
      >
        ?
      </button>
      <span role="status">
        {abierto ? (
          <span ref={globo} className="explica-globo" style={{ '--mover': `${mover}px` } as CSSProperties}>
            {children}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/** Un título con su explicación al lado. */
export function Titular({ children, nivel = 1, ayuda }: { children: string; nivel?: 1 | 2; ayuda: ReactNode }) {
  const H = `h${nivel}` as const;
  return (
    <div className="titular">
      <H>{children}</H>
      <Ayuda sobre={children}>{ayuda}</Ayuda>
    </div>
  );
}
