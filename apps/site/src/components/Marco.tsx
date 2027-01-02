import type { ReactNode } from 'react';
import { LEGALES, RUTAS } from '@/lib/rutas';
import { LanduLogo } from './LanduLogo';
import { Navegacion } from './Navegacion';
import { BotonWhatsapp } from './BotonWhatsapp';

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
          <Navegacion />
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="pie">
        <div className="ancho">
          <LanduLogo size="sm" tone="dark" />
          <p>Proveedores tecnológicos para empresas de toda España, con alguien al lado después de firmar.</p>
          <nav aria-label="Pie">
            <a href={RUTAS.soluciones}>Cómo se resuelve</a>
            <a href={RUTAS.ejemplo}>Hoja de ejemplo</a>
            <a href={RUTAS.licitaciones}>Licitaciones</a>
            <a href={RUTAS.proveedores}>Para proveedores</a>
            <a href={RUTAS.entrar}>Iniciar sesión</a>
            {LEGALES.map(([nombre, ruta]) => (
              <a key={ruta} href={ruta}>
                {nombre}
              </a>
            ))}
          </nav>
        </div>
      </footer>
      <BotonWhatsapp />
    </>
  );
}
