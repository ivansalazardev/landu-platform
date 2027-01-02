'use client';

import { FALTAN_CONDICIONES, type SolicitudConexion } from '@landu/contracts';
import { useCallback, useEffect, useState } from 'react';
import { olvidarSolicitud, recordarSolicitud } from '@/lib/conectar';
import { ErrorZona, zonaApi } from '@/lib/zona-api';
import { LanduLogo } from '../LanduLogo';
import { AceptarCondiciones } from './AceptarCondiciones';
import { PedirEnlace } from './PedirEnlace';

type Estado = 'cargando' | 'fuera' | 'condiciones' | 'nada' | 'fallo' | 'yendo' | SolicitudConexion;

/** Aquí llega quien pulsa «Conectar» en Claude o ChatGPT. Decide sabiendo quién lo pide y para qué. */
export function Conectar() {
  const [solicitud, setSolicitud] = useState('');
  const [e, setE] = useState<Estado>('cargando');
  const [fallo, setFallo] = useState('');
  const leer = useCallback(async () => {
    const s = location.hash.slice(1);
    setSolicitud(s);
    if (!/^[\w-]{43}$/.test(s)) return setE('nada');
    setE('cargando');
    try {
      setE(await zonaApi.verSolicitud(s));
    } catch (x) {
      const estado = x instanceof ErrorZona ? x.estado : 0;
      if (estado === 401) recordarSolicitud(s);
      // Si no, al volver a entrar acabaría otra vez aquí.
      if (estado === 404) olvidarSolicitud();
      setE(
        estado === 401 ? 'fuera' : estado === FALTAN_CONDICIONES ? 'condiciones' : estado === 404 ? 'nada' : 'fallo',
      );
    }
  }, []);
  useEffect(() => {
    const otra = () => void leer();
    otra();
    window.addEventListener('hashchange', otra);
    return () => window.removeEventListener('hashchange', otra);
  }, [leer]);

  async function decidir(acepta: boolean) {
    const antes = e;
    setE('yendo');
    setFallo('');
    try {
      const { ir } = await zonaApi.decidirConexion(solicitud, acepta);
      olvidarSolicitud();
      location.assign(ir);
    } catch (x) {
      if (x instanceof ErrorZona && x.estado === 404) return setE('nada');
      setE(antes);
      setFallo('No se ha podido guardar. Prueba otra vez en un momento.');
    }
  }

  return (
    <main className="zona-mensaje">
      <LanduLogo />
      {typeof e === 'object' ? (
        <>
          <h1>¿Conectar {e.nombre} con Landu?</h1>
          <p>
            Entras como <b>{e.persona}</b>, de {e.empresa}. Podrá:
          </p>
          <ul>
            <li>Proponer ideas de retos en tu nombre. Las revisa un responsable de tu empresa.</li>
            <li>Leer las ideas que has propuesto tú y qué ha pasado con ellas.</li>
          </ul>
          <p>No verá los retos, los proyectos, los mensajes ni los pagos de tu empresa.</p>
          <p className="aviso">
            Al aceptar vuelves a <b>{e.vuelveA}</b>. Si no has pulsado tú «Conectar» allí, no aceptes.
          </p>
          {fallo ? (
            <p className="aviso mal" role="alert">
              {fallo}
            </p>
          ) : null}
          <div className="botones">
            <button type="button" className="boton" onClick={() => void decidir(true)}>
              Conectar
            </button>
            <button type="button" className="boton suave" onClick={() => void decidir(false)}>
              No conectar
            </button>
          </div>
        </>
      ) : e === 'condiciones' ? (
        <AceptarCondiciones api={zonaApi} alAceptar={() => void leer()} alFuera={() => void leer()} />
      ) : (
        <>
          <h1>Conectar con Landu</h1>
          {e === 'cargando' || e === 'yendo' ? <p role="status">Un momento…</p> : null}
          {e === 'fuera' ? (
            <>
              <p>
                Primero entra en Landu. Escribe tu correo de trabajo, abre el enlace que te enviamos en este mismo
                navegador y volverás a esta pantalla.
              </p>
              <PedirEnlace />
            </>
          ) : null}
          {e === 'nada' ? (
            <>
              <p>
                Esta petición no vale o ha caducado. Vuelve a Claude o ChatGPT y pulsa otra vez «Conectar». Si se
                repite, pide a un responsable de tu empresa que te dé acceso a Landu con tu correo.
              </p>
              <p>
                <a href="/zona">Ir a tu zona</a>
              </p>
            </>
          ) : null}
          {e === 'fallo' ? (
            <p className="aviso mal" role="alert">
              No hemos podido abrirlo. Vuelve a cargar la página en un momento.
            </p>
          ) : null}
        </>
      )}
    </main>
  );
}
