import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';

interface Navegacion {
  /** Dirección completa de una pantalla de la zona. */
  href: (ruta: string) => string;
  ir: (ruta: string) => void;
}
export const NavegacionCtx = createContext<Navegacion>({ href: (r) => `/zona/${r}`, ir: () => undefined });

/** Enlace entre pantallas de la zona: no recarga la página y se puede abrir en otra pestaña. */
export function Ir({
  a,
  className,
  children,
  actual,
}: {
  a: string;
  className?: string;
  children: ReactNode;
  actual?: boolean;
}) {
  const { href, ir } = useContext(NavegacionCtx);
  const pulsar = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    ir(a);
  };
  return (
    <a href={href(a)} onClick={pulsar} className={className} aria-current={actual ? 'page' : undefined}>
      {children}
    </a>
  );
}
