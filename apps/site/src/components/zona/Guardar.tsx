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
  /** No se han podido pedir. */
  sinLeer: boolean;
  porCorreo: boolean;
  fallo: string;
  de(ruta: string): Una | undefined;
  /** Cómo quedará al terminar lo que se ha pulsado. */
  marcada(ruta: string): boolean;
  cambiar(l: ResumenLicitacion, si: boolean): void;
  leer(): void;
}

/** Las licitaciones guardadas de la empresa. Se piden otra vez al cambiar de pantalla: otra persona puede guardar. */
export function useGuardado(api: ZonaApi, activo: boolean, pantalla: string): Guardado {
  const [datos, setDatos] = useState<GuardadasZona | null>(null);
  const [sinLeer, setSinLeer] = useState(false);
  const [fallo, setFallo] = useState('');
  const [enCurso, setEnCurso] = useState<{ ruta: string; si: boolean }[]>([]);
  // De una en una y en orden: ninguna respuesta pisa a otra posterior y no se pierde ninguna pulsación.
  const cola = useRef(Promise.resolve());
  const leer = useCallback(() => {
    cola.current = cola.current
      .then(() => api.guardadas())
      .then(
        (d) => {
          setDatos(d);
          setSinLeer(false);
        },
        () => setSinLeer(true),
      );
  }, [api]);
  useEffect(() => {
    if (!activo) return setDatos(null);
    setFallo('');
    leer();
  }, [leer, activo, pantalla]);
  const cambiar = useCallback(
    (l: ResumenLicitacion, si: boolean) => {
      const este = { ruta: l.ruta, si };
      setEnCurso((x) => [...x, este]);
      setFallo('');
      cola.current = cola.current
        .then(() => api.guardar(l.ruta, si))
        .then(setDatos, (e: unknown) => {
          const motivo = (e instanceof ErrorZona && e.message) || 'Prueba otra vez en un momento.';
          setFallo(`No se ha podido ${si ? 'guardar' : 'quitar'} «${l.titulo}». ${motivo}`);
        })
        .then(() => setEnCurso((x) => x.filter((y) => y !== este)));
    },
    [api],
  );
  const de = (ruta: string) => datos?.guardadas.find((g) => g.licitacion.ruta === ruta);
  return {
    guardadas: datos?.guardadas ?? null,
    sinLeer,
    porCorreo: datos?.porCorreo ?? false,
    fallo,
    de,
    marcada: (ruta) => enCurso.filter((x) => x.ruta === ruta).at(-1)?.si ?? Boolean(de(ruta)),
    cambiar,
    leer,
  };
}

export const FalloAlGuardar = ({ guardado }: { guardado: Guardado }) =>
  guardado.fallo ? (
    <p className="aviso mal" role="alert">
      {guardado.fallo}
    </p>
  ) : null;

/** Junto a cada licitación de una lista. */
export function BotonGuardar({ l, guardado }: { l: ResumenLicitacion; guardado: Guardado }) {
  if (!guardado.guardadas) return null;
  const si = guardado.marcada(l.ruta);
  return (
    <button
      type="button"
      className="guardar"
      aria-pressed={si}
      aria-label={`Guardar: ${l.titulo}`}
      title={si ? 'Quitar de guardadas' : 'Guardar'}
      onClick={() => guardado.cambiar(l, !si)}
    >
      <Icono de="guardar" />
    </button>
  );
}

/** En la ficha, con lo que pasará al guardarla. */
export function GuardarFicha({ l, guardado }: { l: Licitacion; guardado: Guardado }) {
  if (!guardado.guardadas) return null;
  const g = guardado.de(l.ruta);
  const si = guardado.marcada(l.ruta);
  // Una cerrada ya no tiene plazo que vigilar; si estaba guardada, se puede quitar.
  if (!si && (l.situacion !== 'abierta' || new Date(l.cierra) <= new Date())) return null;
  return (
    <div className="guardar-ficha">
      <button type="button" className="boton suave" onClick={() => guardado.cambiar(l, !si)}>
        {si ? 'Quitar de guardadas' : guardado.porCorreo ? 'Guardar y avisarme' : 'Guardar'}
      </button>
      <p role="status">{g && si ? cuandoAvisa(g, guardado.porCorreo) : null}</p>
      <FalloAlGuardar guardado={guardado} />
    </div>
  );
}

function cuandoAvisa({ situacion, avisos }: Una, porCorreo: boolean): string {
  if (situacion !== 'abierta') return 'Guardada.';
  if (!porCorreo) return 'Guardada. La verás en «Inicio» la última semana.';
  if (!avisos.length) return 'Guardada. Cierra en menos de dos días.';
  return `Guardada. Os avisamos por correo el ${avisos.map(fecha).join(' y el ')}.`;
}
