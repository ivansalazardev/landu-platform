'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LEGALES, RUTAS } from '@/lib/rutas';
import { trasEntrar } from '@/lib/conectar';
import { ErrorZona, zonaApi } from '@/lib/zona-api';
import { LanduLogo } from '../LanduLogo';
import { useRegistroAbierto } from './Registro';
import { PedirEnlace } from './PedirEnlace';

const CADUCADO = 'Este enlace ya se ha usado o ha caducado. Pide otro con tu correo.';

/**
 * El enlace llega tras la almohadilla, así que no pasa por el servidor de la web. Hay que pulsar un botón:
 * sirve una sola vez y algunos programas de correo abren los enlaces antes que la persona.
 */
export function Entrar() {
  const router = useRouter();
  const [enlace, setEnlace] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);
  const abierto = useRegistroAbierto();
  useEffect(() => {
    const leer = () => {
      setEnlace(location.hash.slice(1));
      setError('');
    };
    leer();
    // Pegar un enlace nuevo en la misma pestaña no recarga la página.
    window.addEventListener('hashchange', leer);
    return () => window.removeEventListener('hashchange', leer);
  }, []);

  async function entrar() {
    setEntrando(true);
    setError('');
    try {
      await zonaApi.entrar(enlace ?? '');
      history.replaceState(null, '', location.pathname);
      router.replace(trasEntrar());
    } catch (e) {
      const estado = e instanceof ErrorZona ? e.estado : 0;
      setError(
        estado === 401 || estado === 400
          ? CADUCADO
          : estado === 429
            ? 'Demasiados intentos. Espera 10 minutos.'
            : 'No se ha podido conectar. Prueba otra vez en un momento.',
      );
      setEntrando(false);
    }
  }

  return (
    <main className="zona-mensaje">
      <LanduLogo />
      <h1>Tu zona de Landu</h1>
      <p>
        {enlace === ''
          ? 'Escribe tu correo y te enviamos un enlace para entrar. No hace falta contraseña.'
          : 'Tus retos, proyectos, incidencias y pagos, en un solo sitio. El enlace sirve una vez y te mantiene dentro 14 días en este navegador.'}
      </p>
      {enlace ? (
        <button type="button" className="boton" disabled={entrando} onClick={() => void entrar()}>
          Entrar
        </button>
      ) : null}
      {error ? (
        <p className="aviso mal" role="alert">
          {error}
        </p>
      ) : null}
      {enlace === '' || error === CADUCADO ? <PedirEnlace /> : null}
      {enlace === '' && abierto ? (
        <p>
          ¿Primera vez aquí? <a href={RUTAS.registro}>Crea tu cuenta</a>.
        </p>
      ) : enlace === '' ? (
        <p>
          ¿Eres proveedor y todavía no tienes acceso? <a href={RUTAS.proveedores}>Pídelo aquí</a>.
        </p>
      ) : null}
      <nav className="enlaces-legales" aria-label="Textos legales">
        {LEGALES.map(([nombre, ruta]) => (
          <a key={ruta} href={ruta}>
            {nombre}
          </a>
        ))}
      </nav>
    </main>
  );
}
