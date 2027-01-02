import type { CondicionesZona } from '@landu/contracts';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { fechaLarga } from '@/lib/formato';
import { RUTAS } from '@/lib/rutas';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';

const COMUN = [
  'Landu es intermediario: el contrato es entre el cliente y el proveedor, y Landu no responde del trabajo.',
  'El cliente paga directamente al proveedor, en los 30 días siguientes a aprobar cada entrega.',
];
/** Lo que más pesa para cada parte. No sustituye al texto entero. */
const LO_PRINCIPAL = {
  cliente: [
    ...COMUN,
    'Landu cobra su comisión al proveedor. A ti no te aplica ningún precio que no hayas aceptado antes.',
  ],
  proveedor: [
    ...COMUN,
    'Landu cobra una comisión al proveedor por los proyectos que consigue aquí. Se la dice antes de cada acuerdo.',
  ],
};
const PARA_TODOS = [
  'Lo que leas de un reto, una propuesta o un proyecto es confidencial, también 3 años después.',
  'Salvo en casos graves, Landu responde como mucho de lo que tu empresa le haya pagado en 12 meses, con un mínimo de 1.000 €.',
];

/** Antes de la zona: un responsable acepta por su empresa. Hasta entonces el servicio no deja hacer nada más. */
export function AceptarCondiciones({
  api,
  alAceptar,
  alFuera,
  alSalir,
}: {
  api: ZonaApi;
  alAceptar: () => void;
  /** La sesión ha terminado: toca volver a entrar. */
  alFuera: () => void;
  alSalir?: () => void;
}) {
  const [c, setC] = useState<CondicionesZona | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState('');

  const cargar = useCallback(async () => {
    setFallo('');
    try {
      const nuevas = await api.condiciones();
      // Mientras tanto las ha aceptado otro responsable.
      if (nuevas.aceptadas) return alAceptar();
      setC(nuevas);
    } catch (x) {
      if (x instanceof ErrorZona && x.estado === 401) return alFuera();
      setFallo('No hemos podido abrirlas. Prueba otra vez en un momento.');
    }
    // Las funciones cambian en cada repintado de quien la usa, y eso no es motivo para volver a pedirlas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  useEffect(() => void cargar(), [cargar]);

  async function aceptar(e: FormEvent) {
    e.preventDefault();
    if (!acepta) return setFallo('Marca la casilla para continuar.');
    setEnviando(true);
    setFallo('');
    try {
      await api.aceptarCondiciones(c!.version);
      alAceptar();
    } catch (x) {
      const estado = x instanceof ErrorZona ? x.estado : 0;
      if (estado === 401) return alFuera();
      setEnviando(false);
      // Ya no es responsable: se le explica quién puede hacerlo.
      if (estado === 403) return void cargar();
      setFallo((x instanceof ErrorZona && x.message) || 'No se ha podido guardar. Prueba otra vez en un momento.');
    }
  }

  const aviso = fallo ? (
    <p className="aviso mal" role="alert">
      {fallo}
    </p>
  ) : null;
  const salir = alSalir ? (
    <button type="button" className="boton suave" onClick={alSalir}>
      Salir
    </button>
  ) : null;
  const otraVez = (
    <button type="button" className="boton" onClick={() => void cargar()}>
      Probar otra vez
    </button>
  );
  const condiciones = (
    <a href={RUTAS.condiciones} target="_blank" rel="noreferrer">
      condiciones de uso
    </a>
  );

  if (!c)
    return fallo ? (
      <>
        <h1>Condiciones de uso</h1>
        {aviso}
        {otraVez}
      </>
    ) : (
      <p role="status">Un momento…</p>
    );
  if (!c.puede)
    return (
      <>
        <h1>Falta un paso de tu empresa</h1>
        <p>
          Un responsable de {c.empresa} tiene que entrar en Landu y aceptar las {condiciones}. Después podrás entrar tú.
        </p>
        {aviso}
        <div className="botones">
          {otraVez}
          {salir}
        </div>
      </>
    );
  return (
    <form className="condiciones" noValidate onSubmit={(e) => void aceptar(e)}>
      <h1>Antes de empezar</h1>
      <p>
        Lee las {condiciones}, versión del {fechaLarga(c.version)}. Esto es lo principal:
      </p>
      <ul>
        {[...LO_PRINCIPAL[c.parte], ...PARA_TODOS].map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <label className="acepto">
        <input
          type="checkbox"
          checked={acepta}
          onChange={(e) => {
            setAcepta(e.target.checked);
            setFallo('');
          }}
        />
        <span>
          Soy {c.persona}. He leído y acepto las condiciones de uso en nombre de {c.empresa}, y puedo hacerlo.
        </span>
      </label>
      {aviso}
      <div className="botones">
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Aceptar y entrar'}
        </button>
        {salir}
      </div>
      <p className="info-datos">
        Cómo tratamos tus datos está en la{' '}
        <a href={RUTAS.privacidad} target="_blank" rel="noreferrer">
          política de privacidad
        </a>
        .
      </p>
    </form>
  );
}
