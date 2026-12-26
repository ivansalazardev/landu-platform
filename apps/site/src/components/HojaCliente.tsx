'use client';

import type { HojaEntregada } from '@landu/contracts';
import { useEffect, useState } from 'react';
import { ErrorApi, leerHoja } from '@/lib/panel-api';
import { HojaRevisada } from './HojaRevisada';

export function HojaCliente() {
  const [hoja, setHoja] = useState<HojaEntregada | null>(null);
  const [aviso, setAviso] = useState('Abriendo tu hoja…');

  useEffect(() => {
    let vigente = true;
    const abrir = () => {
      const token = location.hash.slice(1);
      setHoja(null);
      setAviso('Abriendo tu hoja…');
      (token ? leerHoja(token) : Promise.reject(new ErrorApi(404))).then(
        (h) => vigente && setHoja(h),
        (e) =>
          vigente &&
          setAviso(
            e instanceof ErrorApi && e.estado === 404
              ? 'Este enlace no lleva a ninguna hoja. Comprueba que esté completo.'
              : 'No hemos podido abrir la hoja. Prueba otra vez en un momento.',
          ),
      );
    };
    abrir();
    addEventListener('hashchange', abrir);
    return () => {
      vigente = false;
      removeEventListener('hashchange', abrir);
    };
  }, []);

  return (
    <section className="ejemplo">
      <div className="ancho">
        <div className="ejemplo-texto">
          <h1>{hoja ? 'Vuestra hoja' : 'Hoja de Landu'}</h1>
          {hoja ? (
            <>
              <p>
                Revisada por Landu el{' '}
                {new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(new Date(hoja.entregadaAt))}.
                Es vuestra: podéis usarla con cualquier proveedor.
              </p>
              <p>
                Si queréis que busquemos opciones, responded al correo en el que os llegó este enlace.
                Quien tenga el enlace puede abrirla.
              </p>
            </>
          ) : (
            <p role="status">{aviso}</p>
          )}
        </div>
        {hoja ? <HojaRevisada {...hoja} /> : null}
      </div>
    </section>
  );
}
