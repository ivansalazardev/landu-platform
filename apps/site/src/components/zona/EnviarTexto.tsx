import { useId, useState } from 'react';

/** Un texto y su botón. Solo se vacía cuando el servicio confirma que lo ha guardado. */
export function EnviarTexto({
  etiqueta,
  boton,
  suave,
  maximo = 2000,
  ocupado,
  enviar,
}: {
  etiqueta: string;
  boton: string;
  suave?: boolean;
  maximo?: number;
  ocupado: boolean;
  enviar: (texto: string) => Promise<boolean>;
}) {
  const id = useId();
  const [texto, setTexto] = useState('');
  return (
    <form
      className="enviar-texto"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await enviar(texto)) setTexto('');
      }}
    >
      <div className="campo">
        <label htmlFor={id}>{etiqueta}</label>
        <textarea
          id={id}
          rows={3}
          required
          maxLength={maximo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </div>
      <button type="submit" className={suave ? 'boton suave' : 'boton'} disabled={ocupado || !texto.trim()}>
        {boton}
      </button>
    </form>
  );
}
