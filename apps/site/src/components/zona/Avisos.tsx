import type { InicioZona, TipoAviso } from '@landu/contracts';
import { useEffect, useState } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { Titular } from './Ayuda';

const NOMBRE: Record<TipoAviso, string> = {
  retos: 'Retos nuevos que encajan contigo',
  mensajes: 'Mensajes nuevos',
  ideas: 'Novedades de las ideas',
  licitaciones: 'Licitaciones guardadas que van a cerrar',
};

/** Qué correos recibe la persona. Solo salen los que le pueden llegar. */
export function Avisos({
  avisos,
  api,
  alCambiar,
}: {
  avisos: InicioZona['avisos'];
  api: ZonaApi;
  alCambiar: () => void;
}) {
  return (
    <>
      <Titular ayuda="Lo que tiene un plazo o necesita una decisión tuya te llega siempre: acuerdos, entregas, incidencias y propuestas.">
        Qué correos recibo
      </Titular>
      {avisos ? (
        <div className="caso">
          {(Object.entries(avisos) as [TipoAviso, boolean][]).map(([tipo, si]) => (
            <Interruptor key={tipo} tipo={tipo} inicial={si} api={api} alCambiar={alCambiar} />
          ))}
        </div>
      ) : (
        <p className="aviso">Entras sin correo, así que no te enviamos ninguno.</p>
      )}
    </>
  );
}

/** Se guarda al pulsarlo. Si falla, vuelve a como estaba. */
export function Interruptor({
  tipo,
  inicial,
  api,
  alCambiar,
  children = NOMBRE[tipo],
}: {
  tipo: TipoAviso;
  inicial: boolean;
  api: ZonaApi;
  alCambiar?: () => void;
  children?: string;
}) {
  const [si, setSi] = useState(inicial);
  // Puede haberse cambiado en otra pantalla.
  useEffect(() => setSi(inicial), [inicial]);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState(false);
  return (
    <div className="si-no">
      <label>
        <input
          type="checkbox"
          checked={si}
          onChange={async (e) => {
            if (ocupado) return;
            const nuevo = e.target.checked;
            setSi(nuevo);
            setFallo(false);
            setOcupado(true);
            try {
              await api.ajustar({ avisos: { [tipo]: nuevo } });
              alCambiar?.();
            } catch {
              setSi(!nuevo);
              setFallo(true);
            } finally {
              setOcupado(false);
            }
          }}
        />
        {children}
      </label>
      {fallo ? <span role="alert">No se ha podido guardar.</span> : null}
    </div>
  );
}
