import type { ReactNode } from 'react';
import { RUTAS } from '@/lib/rutas';
import { LanduLogo } from './LanduLogo';

export function Marco({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <header className="cabecera">
        <div className="ancho">
          <a href={RUTAS.inicio} aria-label="Landu, inicio">
            <LanduLogo tone="dark" />
          </a>
          <nav aria-label="Principal">
            <a href={RUTAS.ejemplo}>Hoja de ejemplo</a>
            <a href={RUTAS.oportunidades}>Para proveedores</a>
            <a className="boton claro" href={RUTAS.calcular}>
              Calcular el coste
            </a>
          </nav>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="pie">
        <div className="ancho">
          <LanduLogo size="sm" tone="dark" />
          <p>Tecnología para la industria, con alguien al lado después de firmar. Para industrias de toda España.</p>
        </div>
      </footer>
    </>
  );
}
