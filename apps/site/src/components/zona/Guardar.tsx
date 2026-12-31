import type { GuardadasZona } from '@landu/contracts';
import type { Licitacion, ResumenLicitacion, SituacionLicitacion } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { fecha } from '@/lib/zona-textos';
import { Icono } from './Piezas';

type Una = GuardadasZona['guardadas'][number];
export const QUE_PASO: Record<SituacionLicitacion, string> = {
  abierta: 'Plazo cerrado',
  cerrada: 'Plazo cerrado',
  adjudicada: 'Adjudicada',
  anulada: 'Anulada',
};

export interface Guardado {
  /** `null` hasta que llegan: mientras tanto no se puede guardar ni quitar. */
  guardadas: Una[] | null;
  porCorreo: boolean;
  fallo: string;
  ocupado: boolean;
  de(ruta: string): Una | undefined;
  cambiar(ruta: string, si: boolean): void;
}

/** Las licitaciones guardadas de la empresa. Se piden otra vez al cambiar de pantalla: otra persona puede guardar. */
export function useGuardado(api: ZonaApi, activo: boolean, pantalla: string): Guardado {
  const [datos, setDatos] = useState<GuardadasZona | null>(null);
  const [fallo, setFallo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  // Una respuesta que llega tarde no pisa lo que se ha cambiado después.
  const turno = useRef(0);
  useEffect(() => {
    if (!activo) return setDatos(null);
    setFallo('');
    const mio = ++turno.current;
    api.guardadas().then(
      (d) => mio === turno.current && setDatos(d),
      // Sin ellas se puede seguir mirando licitaciones: se reintenta en la pantalla siguiente.
      () => undefined,
    );
  }, [api, activo, pantalla]);
  const cambiar = useCallback(
    (ruta: string, si: boolean) => {
      const mio = ++turno.current;
      setOcupado(true);
      setFallo('');
      api
        .guardar(ruta, si)
        .then(
          (d) => mio === turno.current && setDatos(d),
          (e: unknown) =>
            setFallo((e instanceof ErrorZona && e.message) || 'No se ha podido guardar el cambio. Prueba otra vez.'),
        )
        .finally(() => setOcupado(false));
    },
    [api],
  );
  return {
    guardadas: datos?.guardadas ?? null,
    porCorreo: datos?.porCorreo ?? false,
    fallo,
    ocupado,
    de: (ruta) => datos?.guardadas.find((g) => g.licitacion.ruta === ruta),
    cambiar,
  };
}

/** Junto a cada licitación de una lista. */
export function BotonGuardar({ l, guardado }: { l: ResumenLicitacion; guardado: Guardado }) {
  if (!guardado.guardadas) return null;
  const si = Boolean(guardado.de(l.ruta));
  return (
    <button
      type="button"
      className="guardar"
      aria-pressed={si}
      aria-label={`Guardar: ${l.titulo}`}
      title={si ? 'Quitar de guardadas' : 'Guardar'}
      onClick={() => !guardado.ocupado && guardado.cambiar(l.ruta, !si)}
    >
      <Icono de="guardar" />
    </button>
  );
}

/** En la ficha, con lo que pasará al guardarla. */
export function GuardarFicha({ l, guardado }: { l: Licitacion; guardado: Guardado }) {
  if (!guardado.guardadas) return null;
  const g = guardado.de(l.ruta);
  // Una cerrada ya no tiene plazo que vigilar; si estaba guardada, se puede quitar.
  if (!g && (l.situacion !== 'abierta' || new Date(l.cierra) <= new Date())) return null;
  return (
    <div className="guardar-ficha">
      <button type="button" className="boton suave" onClick={() => !guardado.ocupado && guardado.cambiar(l.ruta, !g)}>
        {g ? 'Quitar de guardadas' : guardado.porCorreo ? 'Guardar y avisarme' : 'Guardar'}
      </button>
      <p role="status">
        {g ? cuandoAvisa(g, guardado.porCorreo) : null}
      </p>
      {guardado.fallo ? (
        <p className="aviso mal" role="alert">
          {guardado.fallo}
        </p>
      ) : null}
    </div>
  );
}

function cuandoAvisa({ situacion, avisos }: Una, porCorreo: boolean): string {
  if (situacion !== 'abierta') return 'Guardada.';
  if (!porCorreo) return 'Guardada. La verás en «Inicio» la última semana.';
  if (!avisos.length) return 'Guardada. Cierra en menos de dos días: ya no da tiempo a avisarte.';
  return `Guardada. Os avisamos por correo el ${avisos.map(fecha).join(' y el ')}.`;
}
