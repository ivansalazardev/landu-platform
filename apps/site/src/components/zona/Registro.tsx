'use client';

import { RegistroSchema } from '@landu/contracts';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { RUTAS } from '@/lib/rutas';
import { ErrorZona, registrarse, registroAbierto } from '@/lib/zona-api';
import { LanduLogo } from '../LanduLogo';
import { Icono, type NombreIcono } from './Piezas';

/** `null` mientras no se sabe. */
export function useRegistroAbierto(): boolean | null {
  const [abierto, setAbierto] = useState<boolean | null>(null);
  useEffect(() => void registroAbierto().then(setAbierto), []);
  return abierto;
}

const PARTES: [valor: 'cliente' | 'proveedor', titulo: string, detalle: string, icono: NombreIcono][] = [
  ['cliente', 'Tengo un reto', 'Busco quien lo resuelva', 'bombilla'],
  ['proveedor', 'Resuelvo retos', 'Empresa o freelance', 'brujula'],
];
const CAMPOS = [
  ['persona', 'Tu nombre', { maxLength: 120, autoComplete: 'name' }],
  ['empresa', 'Empresa', { maxLength: 160, autoComplete: 'organization' }],
  ['correo', 'Correo de trabajo', { maxLength: 200, type: 'email', autoComplete: 'email' }],
] as const;

/** Cuatro datos y un enlace al correo. Lo demás se pregunta dentro, de uno en uno. */
export function Registro({ infoDatos }: { infoDatos?: ReactNode }) {
  const abierto = useRegistroAbierto();
  const [f, setF] = useState({ parte: '', empresa: '', persona: '', correo: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<'inicial' | 'enviando' | 'enviado' | number>('inicial');
  useEffect(() => {
    const soy = new URLSearchParams(location.search).get('soy');
    if (soy === 'cliente' || soy === 'proveedor') setF((x) => ({ ...x, parte: soy }));
  }, []);
  const poner = (clave: string, valor: string) => {
    setF({ ...f, [clave]: valor });
    setErrores({ ...errores, [clave]: '' });
  };
  async function enviar(e: FormEvent) {
    e.preventDefault();
    const datos = RegistroSchema.safeParse(f);
    if (!datos.success) {
      const nuevos = Object.fromEntries(datos.error.issues.map((i) => [String(i.path[0]), i.message]));
      setErrores(nuevos);
      const primero = ['parte', ...CAMPOS.map(([c]) => c as string)].find((c) => nuevos[c]);
      document.getElementById(`registro-${primero}`)?.focus();
      return;
    }
    setEstado('enviando');
    try {
      await registrarse(datos.data);
      setEstado('enviado');
    } catch (x) {
      setEstado(x instanceof ErrorZona ? x.estado : 0);
    }
  }
  const error = (clave: string) =>
    errores[clave] ? (
      <p className="error" id={`registro-${clave}-error`}>
        {errores[clave]}
      </p>
    ) : null;

  if (abierto === false)
    return (
      <main className="zona-mensaje">
        <LanduLogo />
        <h1>Pronto podrás crear tu cuenta aquí</h1>
        <p>Mientras tanto, cuéntanos qué necesitas y te abrimos la puerta nosotros.</p>
        <div className="botones">
          <a className="boton" href={RUTAS.calcular}>
            Tengo un reto
          </a>
          <a className="boton suave" href={RUTAS.proveedores}>
            Soy proveedor
          </a>
        </div>
      </main>
    );
  if (estado === 'enviado')
    return (
      <main className="zona-mensaje">
        <LanduLogo />
        <h1>Mira tu correo</h1>
        <p role="status">
          Si {f.correo} es correcto, te llegará un enlace para entrar en un par de minutos. Mira también en el correo no
          deseado.
        </p>
        <button type="button" className="enlace" onClick={() => setEstado('inicial')}>
          Corregir el correo
        </button>
      </main>
    );
  return (
    <main className="zona-mensaje registro" aria-busy={abierto === null}>
      <LanduLogo />
      <h1>Crea tu cuenta</h1>
      <form noValidate onSubmit={(e) => void enviar(e)}>
        <fieldset>
          <legend className="solo-lector">Qué necesitas</legend>
          {PARTES.map(([valor, titulo, detalle, icono], i) => (
            <label key={valor}>
              <input
                type="radio"
                name="parte"
                {...(i ? {} : { id: 'registro-parte' })}
                checked={f.parte === valor}
                onChange={() => poner('parte', valor)}
              />
              <span>
                <Icono de={icono} />
                <b>{titulo}</b>
                <span>{detalle}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error('parte')}
        {CAMPOS.map(([clave, etiqueta, props]) => (
          <div className="campo" key={clave}>
            <label htmlFor={`registro-${clave}`}>
              {clave === 'empresa' && f.parte === 'proveedor'
                ? 'Empresa, o tu nombre si trabajas por tu cuenta'
                : etiqueta}
            </label>
            <input
              id={`registro-${clave}`}
              {...props}
              value={f[clave]}
              onChange={(e) => poner(clave, e.target.value)}
              {...(errores[clave] ? { 'aria-invalid': true, 'aria-describedby': `registro-${clave}-error` } : {})}
            />
            {error(clave)}
          </div>
        ))}
        {infoDatos}
        <button type="submit" className="boton" disabled={estado === 'enviando' || !abierto}>
          {estado === 'enviando' ? 'Enviando…' : 'Crear mi cuenta'}
        </button>
        {typeof estado === 'number' ? (
          <p className="aviso mal" role="alert">
            {estado === 429
              ? 'Demasiados intentos. Espera 10 minutos.'
              : 'No se ha podido enviar. Lo que has escrito sigue aquí; prueba otra vez en un momento.'}
          </p>
        ) : null}
      </form>
      <p>
        Sin contraseña: entras con un enlace que te llega al correo. ¿Ya tienes cuenta? <a href={RUTAS.entrar}>Entra</a>
        .
      </p>
    </main>
  );
}
