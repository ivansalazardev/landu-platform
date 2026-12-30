import type { RelacionZona } from '@landu/contracts';
import { CUALQUIERA, type Busqueda } from '@landu/core';
import { useEffect, useState } from 'react';
import { PRESUPUESTOS, PROVINCIAS, SECTORES } from '@/lib/problemas';
import type { ZonaApi } from '@/lib/zona-api';
import { CamposCriterios } from './CamposCriterios';
import { CamposPersona, PERSONA_NUEVA } from './CamposPersona';

const EN_TRES_SEMANAS = 21 * 86_400_000;
const dia = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Cómo quiere el cliente que se busque fuera. Todo trae una respuesta puesta: solo se toca lo que importe. */
export function FormBusqueda({
  api,
  previa,
  persona,
  ocupado,
  enviar,
}: {
  api: ZonaApi;
  /** Lo que pidió la otra vez, si vuelve a buscar. */
  previa: Busqueda | null;
  /** Si busca a una persona concreta, con su prueba. */
  persona: boolean;
  ocupado: boolean;
  enviar: (b: Busqueda) => Promise<boolean>;
}) {
  const [b, setB] = useState<Busqueda>(() => ({
    ...(previa ?? {
      criterios: { ...CUALQUIERA, ambito: 'nacional' },
      paraTodos: true,
      invitados: [],
      sector: '',
      provincia: '',
      presupuesto: '',
      requisitos: '',
      proponerAntes: dia(Date.now() + EN_TRES_SEMANAS),
    }),
    persona: persona ? (previa?.persona ?? PERSONA_NUEVA) : null,
  }));
  // `null`: no se han podido leer. Los que ya estaban elegidos se mandan igual.
  const [conocidos, setConocidos] = useState<RelacionZona[] | null>([]);
  useEffect(() => void api.relaciones().then(setConocidos, () => setConocidos(null)), [api]);
  const pon = (k: 'sector' | 'provincia' | 'presupuesto' | 'requisitos' | 'proponerAntes') => ({
    id: `busqueda-${k}`,
    value: b[k],
    onChange: (e: { target: { value: string } }) => setB({ ...b, [k]: e.target.value }),
  });
  return (
    <form
      className="caso busqueda"
      aria-label="A quién buscáis"
      onSubmit={(e) => {
        e.preventDefault();
        void enviar(b);
      }}
    >
      {b.persona ? <CamposPersona id="busqueda-" p={b.persona} cambiar={(p) => setB({ ...b, persona: p })} /> : null}
      <CamposCriterios
        persona={persona}
        c={b.criterios}
        cambiar={(criterios) => setB({ ...b, criterios })}
        paraTodos={b.paraTodos}
        cambiarParaTodos={(paraTodos) => setB({ ...b, paraTodos })}
      />
      {conocidos === null ? (
        <p className="aviso mal" role="alert">
          No hemos podido leer con qué proveedores trabajáis. Recarga la página si quieres elegir alguno.
        </p>
      ) : null}
      {conocidos?.length ? (
        <fieldset className="opciones">
          <legend>Proveedores con los que ya trabajáis</legend>
          <p>Los que marques reciben el reto, cumplan o no lo de arriba.</p>
          <div>
            {conocidos.map(({ empresa }) => (
              <label key={empresa.id}>
                <input
                  type="checkbox"
                  checked={b.invitados.includes(empresa.id)}
                  onChange={(e) =>
                    setB({
                      ...b,
                      invitados: e.target.checked
                        ? [...b.invitados, empresa.id]
                        : b.invitados.filter((x) => x !== empresa.id),
                    })
                  }
                />
                <span>{empresa.nombre}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {b.paraTodos ? null : (
        <p className="consejo">Landu invitará también a los que mejor encajen entre los que conoce.</p>
      )}
      <div className="par">
        <div className="campo">
          <label htmlFor="busqueda-presupuesto">Presupuesto</label>
          <select {...pon('presupuesto')}>
            <option value="">Sin decir</option>
            {PRESUPUESTOS.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="busqueda-proponerAntes">Recibir propuestas hasta</label>
          <input type="date" required min={dia(Date.now())} {...pon('proponerAntes')} />
        </div>
        <div className="campo">
          <label htmlFor="busqueda-sector">Vuestro sector</label>
          <select {...pon('sector')}>
            <option value="">Sin decir</option>
            {SECTORES.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="busqueda-provincia">Dónde está el problema</label>
          <select {...pon('provincia')}>
            <option value="">Sin decir</option>
            {PROVINCIAS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="campo">
        <label htmlFor="busqueda-requisitos">Qué tiene que cumplir (certificados, seguros, idiomas…)</label>
        <textarea rows={2} maxLength={1000} {...pon('requisitos')} />
      </div>
      <button type="submit" className="boton" disabled={ocupado}>
        Enviar a Landu
      </button>
      <p className="nota-pie">
        Landu prepara la ficha sin el nombre de tu empresa ni tu provincia. La publicas tú cuando la hayas visto.
      </p>
    </form>
  );
}
