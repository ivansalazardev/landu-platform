'use client';

import { SolicitudAltaSchema } from '@landu/contracts';
import { useRef, useState, type FormEvent } from 'react';
import { ErrorZona, pedirAlta } from '@/lib/zona-api';

const CAMPOS = [
  ['empresa', 'Empresa', { maxLength: 160, autoComplete: 'organization' }],
  ['persona', 'Tu nombre', { maxLength: 120, autoComplete: 'name' }],
  ['correo', 'Correo de trabajo', { maxLength: 200, type: 'email', autoComplete: 'email' }],
  ['web', 'Web (opcional)', { maxLength: 200, autoComplete: 'url' }],
] as const;
const VACIO = { empresa: '', persona: '', correo: '', web: '', ofrece: 'proyectos', especialidad: '' };

/** Un proveedor pide entrar. No abre nada por sí solo: lo revisa una persona de Landu. */
export function PedirAcceso() {
  const [f, setF] = useState(VACIO);
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<'inicial' | 'enviando' | 'enviado' | 'error' | 'sin_conexion'>('inicial');
  // El mismo identificador en los reintentos: repetir no duplica la solicitud.
  const envio = useRef('');
  const cambiar = (clave: string) => (e: { target: { value: string } }) => {
    setF({ ...f, [clave]: e.target.value });
    setErrores({ ...errores, [clave]: '' });
    envio.current = '';
  };
  const marca = (clave: string) =>
    errores[clave] ? { 'aria-invalid': true, 'aria-describedby': `alta-${clave}-error` } : {};
  const error = (clave: string) =>
    errores[clave] ? (
      <p className="error" id={`alta-${clave}-error`}>
        {errores[clave]}
      </p>
    ) : null;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    envio.current ||= crypto.randomUUID();
    const datos = SolicitudAltaSchema.safeParse({ ...f, envioId: envio.current, aceptaContacto: acepta });
    if (!datos.success) {
      const nuevos = Object.fromEntries(datos.error.issues.map((i) => [String(i.path[0]), i.message]));
      setErrores(nuevos);
      const primero = [...CAMPOS.map(([c]) => c as string), 'especialidad', 'aceptaContacto'].find((c) => nuevos[c]);
      if (primero) document.getElementById(`alta-${primero}`)?.focus();
      return;
    }
    setEstado('enviando');
    try {
      await pedirAlta(datos.data);
      setEstado('enviado');
    } catch (x) {
      setEstado(
        x instanceof ErrorZona && x.estado === 0 && !process.env.NEXT_PUBLIC_API_URL ? 'sin_conexion' : 'error',
      );
    }
  }

  if (estado === 'enviado')
    return (
      <p className="consejo" role="status">
        Recibido. Lo revisamos y te respondemos a {f.correo}. Si encaja, te llegará el enlace para entrar.
      </p>
    );
  return (
    <form className="pedir-acceso" noValidate onSubmit={(e) => void enviar(e)}>
      <div className="dos">
        {CAMPOS.map(([clave, etiqueta, props]) => (
          <div className="campo" key={clave}>
            <label htmlFor={`alta-${clave}`}>{etiqueta}</label>
            <input id={`alta-${clave}`} {...props} {...marca(clave)} value={f[clave]} onChange={cambiar(clave)} />
            {error(clave)}
          </div>
        ))}
      </div>
      <div className="campo">
        <label htmlFor="alta-ofrece">Qué ofrecéis</label>
        <select id="alta-ofrece" value={f.ofrece} onChange={cambiar('ofrece')}>
          <option value="proyectos">Proyectos y desarrollo a medida</option>
          <option value="software">Software propio</option>
          <option value="ambos">Las dos cosas</option>
        </select>
      </div>
      <div className="campo">
        <label htmlFor="alta-especialidad">Qué problemas resolvéis mejor que nadie</label>
        <textarea
          id="alta-especialidad"
          rows={4}
          maxLength={2000}
          {...marca('especialidad')}
          value={f.especialidad}
          onChange={cambiar('especialidad')}
        />
        {error('especialidad')}
      </div>
      <label className="acepto">
        <input
          id="alta-aceptaContacto"
          type="checkbox"
          {...marca('aceptaContacto')}
          checked={acepta}
          onChange={(e) => {
            setAcepta(e.target.checked);
            setErrores({ ...errores, aceptaContacto: '' });
          }}
        />
        <span>Podéis usar estos datos para valorar mi solicitud y responderme.</span>
      </label>
      {error('aceptaContacto')}
      <button type="submit" className="boton" disabled={estado === 'enviando'}>
        {estado === 'enviando' ? 'Enviando…' : 'Pedir acceso'}
      </button>
      <div aria-live="polite">
        {estado === 'sin_conexion' ? (
          <p className="aviso">Esta es una versión de prueba: no se ha enviado y Landu no ha recibido nada.</p>
        ) : null}
        {estado === 'error' ? (
          <p className="aviso mal">No ha llegado. Lo que has escrito sigue aquí; prueba otra vez en un momento.</p>
        ) : null}
      </div>
    </form>
  );
}
