'use client';

import { NOVEDADES, PLANES, type PlanAbierto } from '@landu/contracts';
import { useEffect, useState } from 'react';
import { abrirPlan, ErrorApi, novedadesPlan } from '@/lib/panel-api';
import { RUTAS } from '@/lib/rutas';

/** Adonde lleva el enlace del correo. El secreto va tras la almohadilla para que no llegue a ningún registro. */
export function AbrirPlan() {
  const [abierto, setAbierto] = useState<PlanAbierto | null>(null);
  const [aviso, setAviso] = useState('Abriendo tu plan…');
  const [resultado, setResultado] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let turno = 0;
    const abrir = () => {
      const mio = (turno += 1);
      const enlace = location.hash.slice(1);
      setAbierto(null);
      setResultado('');
      setAviso('Abriendo tu plan…');
      (enlace ? abrirPlan(enlace) : Promise.reject(new ErrorApi(404))).then(
        (r) => mio === turno && setAbierto(r),
        (e) =>
          mio === turno &&
          setAviso(
            e instanceof ErrorApi && [400, 404].includes(e.estado)
              ? 'Este enlace ya no vale o no está completo. Puedes volver a pedir el plan.'
              : 'No hemos podido abrirlo. Recarga la página en un momento.',
          ),
      );
    };
    abrir();
    addEventListener('hashchange', abrir);
    return () => {
      turno = -1;
      removeEventListener('hashchange', abrir);
    };
  }, []);

  async function cambiar(quiere: boolean) {
    setOcupado(true);
    try {
      setAbierto(await novedadesPlan(location.hash.slice(1), quiere));
      setResultado(quiere ? 'Hecho: te escribiremos con novedades.' : 'Hecho: ya no te escribiremos con novedades.');
    } catch {
      setResultado('No hemos podido guardarlo. Prueba otra vez en un momento.');
    } finally {
      setOcupado(false);
    }
  }

  if (!abierto)
    return (
      <div className="ancho bloque">
        <h1>Tu plan de proyecto</h1>
        <p className="entrada" role="status">
          {aviso}
        </p>
        <p className="ver-planes">
          <a href={RUTAS.soluciones}>Ver todos los planes</a>
        </p>
      </div>
    );
  return (
    <div className="ancho bloque">
      <h1>{PLANES[abierto.plan]}</h1>
      <p className="entrada">Ya puedes abrir el plan completo y guardarlo.</p>
      <p className="ver-planes plan-acciones">
        <a className="boton" href={`/planes/${abierto.plan}.pdf`} target="_blank" rel="noreferrer">
          Abrir el PDF
        </a>
        <a className="boton suave" href={RUTAS.calcular}>
          Contar mi reto
        </a>
      </p>
      <section className="plan-novedades">
        <h2>Novedades de Landu</h2>
        <p>{abierto.novedades ? 'Recibes novedades de Landu en tu correo.' : NOVEDADES.texto}</p>
        <button
          type="button"
          className="boton suave"
          disabled={ocupado}
          onClick={() => void cambiar(!abierto.novedades)}
        >
          {abierto.novedades ? 'Darme de baja' : 'Quiero recibirlas'}
        </button>
        <p role="status">{resultado}</p>
      </section>
    </div>
  );
}
