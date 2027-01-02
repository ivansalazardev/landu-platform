'use client';

import { PedirPlanSchema, type NombrePlan } from '@landu/contracts';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ErrorApi, pedirPlan } from '@/lib/panel-api';

/** Se envía por correo, y no se abre aquí: así se sabe que la dirección es de quien la escribe. */
export function PedirPlan({ plan, infoDatos }: { plan: NombrePlan; infoDatos: ReactNode }) {
  const [correo, setCorreo] = useState('');
  const [enviadoA, setEnviadoA] = useState('');
  const [error, setError] = useState('');
  const [estado, setEstado] = useState<'inicial' | 'enviando' | 'enviado'>('inicial');
  // El mismo identificador en los reintentos: repetir no manda otro correo.
  const envio = useRef('');
  const campo = useRef<HTMLInputElement>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    envio.current ||= crypto.randomUUID();
    const p = PedirPlanSchema.safeParse({ envioId: envio.current, plan, correo });
    if (!p.success) {
      setError('Revisa el correo: le falta algo.');
      campo.current?.focus();
      return;
    }
    setError('');
    setEstado('enviando');
    try {
      await pedirPlan(p.data);
      setEnviadoA(p.data.correo);
      setEstado('enviado');
    } catch (x) {
      setEstado('inicial');
      setError(
        x instanceof ErrorApi && x.estado === 0
          ? 'Esta es una versión de prueba: no se ha enviado nada.'
          : x instanceof ErrorApi && x.estado === 429
            ? 'Demasiadas peticiones seguidas. Prueba otra vez en 10 minutos.'
            : x instanceof ErrorApi && x.message
              ? x.message
              : 'No hemos podido enviarlo. Prueba otra vez en un momento.',
      );
    }
  }

  if (estado === 'enviado')
    return (
      <p className="consejo" role="status">
        Te lo enviamos a {enviadoA}. Si no lo ves en unos minutos, mira en el correo no deseado.
      </p>
    );
  return (
    <form noValidate onSubmit={(e) => void enviar(e)}>
      <div className="campo">
        <label htmlFor="plan-correo">Tu correo</label>
        <input
          id="plan-correo"
          ref={campo}
          type="email"
          autoComplete="email"
          maxLength={200}
          value={correo}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'plan-error' : undefined}
          onChange={(e) => {
            setCorreo(e.target.value);
            setError('');
            envio.current = '';
          }}
        />
        {error ? (
          <p className="error" id="plan-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      {infoDatos}
      <button type="submit" className="boton" disabled={estado === 'enviando'}>
        {estado === 'enviando' ? 'Enviando…' : 'Enviarme el plan'}
      </button>
    </form>
  );
}
