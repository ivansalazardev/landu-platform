import { PROVINCIAS } from '@landu/contracts';
import { FUERA_DE_ESPANA, type PerfilProveedor } from '@landu/core';
import { PERFIL } from '@/lib/zona-textos';

/** Tal como se escribe, antes de comprobarlo. */
export type PerfilEscrito = Record<Exclude<keyof PerfilProveedor, 'habilidades' | 'casos'>, string>;
export const PERFIL_VACIO: PerfilEscrito = {
  ofrece: 'proyectos',
  tipo: 'empresa',
  provincia: '',
  trabajo: 'ambos',
  anos: '',
};
/** Sin rellenar no son cero años. */
export const leerPerfil = (p: PerfilEscrito) => ({ ...p, anos: p.anos.trim() ? Number(p.anos) : NaN });

const LISTAS = [
  ['tipo', 'Quién eres', PERFIL.tipo],
  ['ofrece', 'Qué ofreces', PERFIL.ofrece],
  ['trabajo', 'Cómo trabajas', PERFIL.trabajo],
] as const;

interface Props {
  id: string;
  p: PerfilEscrito;
  cambiar: (clave: keyof PerfilEscrito, valor: string) => void;
  errores?: Record<string, string>;
}

/** Lo que decide qué retos le llegan a un proveedor. */
export const CamposPerfil = ({ id, p, cambiar, errores }: Props) => (
  <div className="dos">
    {LISTAS.map(([k, etiqueta, opciones]) => (
      <div className="campo" key={k}>
        <label htmlFor={`${id}-${k}`}>{etiqueta}</label>
        <select id={`${id}-${k}`} value={p[k]} onChange={(e) => cambiar(k, e.target.value)}>
          {opciones.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      </div>
    ))}
    <AnosYProvincia id={id} p={p} cambiar={cambiar} errores={errores} />
  </div>
);

export function AnosYProvincia({ id, p, cambiar, errores = {} }: Props) {
  const props = (k: 'provincia' | 'anos') => ({
    id: `${id}-${k}`,
    value: p[k],
    onChange: (e: { target: { value: string } }) => cambiar(k, e.target.value),
    ...(errores[k] ? { 'aria-invalid': true, 'aria-describedby': `${id}-${k}-error` } : {}),
  });
  const error = (k: string) =>
    errores[k] ? (
      <p className="error" id={`${id}-${k}-error`}>
        {errores[k]}
      </p>
    ) : null;
  return (
    <>
      <div className="campo">
        <label htmlFor={`${id}-provincia`}>Dónde estás</label>
        <select required {...props('provincia')}>
          <option value="">Elige una provincia</option>
          <option value={FUERA_DE_ESPANA}>Fuera de España</option>
          {PROVINCIAS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {error('provincia')}
      </div>
      <div className="campo">
        <label htmlFor={`${id}-anos`}>Años de experiencia</label>
        <input type="number" inputMode="numeric" min={0} max={80} required {...props('anos')} />
        {error('anos')}
      </div>
    </>
  );
}
