import { HABILIDADES_HABITUALES } from '@landu/core';
import { useId, useRef } from 'react';

const igual = (a: string) => (b: string) => a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es');

/** Las elegidas más lo que se ha quedado escrito sin pulsar Intro: si no, se perdería al guardar. */
export function conLoEscrito(valor: string[], texto: string): string[] {
  const lista = [...valor];
  for (const n of texto.split(',').map((x) => x.trim())) if (n && !lista.some(igual(n))) lista.push(n);
  return lista;
}

/** Lo que sabe hacer un proveedor: se pulsa lo habitual y se escribe lo demás. */
export function Habilidades({
  etiqueta,
  valor,
  cambiar,
  texto,
  escribir,
  error,
}: {
  etiqueta: string;
  valor: string[];
  cambiar: (v: string[]) => void;
  /** Lo que está escribiendo. Quien guarda lo suma con `conLoEscrito`. */
  texto: string;
  escribir: (v: string) => void;
  error?: string;
}) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const propias = valor.filter((v) => !HABILIDADES_HABITUALES.some(igual(v)));
  const pulsar = (h: string) => {
    if (!valor.some(igual(h))) return cambiar([...valor, h]);
    cambiar(valor.filter((x) => !igual(h)(x)));
    // El botón de una propia desaparece: el teclado no se queda sin sitio.
    if (propias.includes(h)) campo.current?.focus();
  };
  return (
    <div className="habilidades" role="group" aria-labelledby={`${id}-titulo`}>
      <b id={`${id}-titulo`}>{etiqueta}</b>
      <ul>
        {[...HABILIDADES_HABITUALES, ...propias].map((h) => (
          <li key={h}>
            <button type="button" aria-pressed={valor.some(igual(h))} onClick={() => pulsar(h)}>
              {h}
            </button>
          </li>
        ))}
      </ul>
      <div className="campo">
        <label htmlFor={id}>¿Algo más? Escríbelo y pulsa Intro</label>
        <input
          id={id}
          ref={campo}
          maxLength={400}
          value={texto}
          onChange={(e) => escribir(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !texto.trim()) return;
            e.preventDefault();
            cambiar(conLoEscrito(valor, texto));
            escribir('');
          }}
          {...(error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {})}
        />
        {error ? (
          <p className="error" id={`${id}-error`}>
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
