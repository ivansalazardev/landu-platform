import { useId, useState } from 'react';

/** Un botón que, al pulsarlo, deja añadir unas palabras. Se puede guardar sin ellas si no hacen falta. */
export function ConNota({
  abrir,
  etiqueta,
  boton,
  obligatoria = false,
  ocupado,
  enviar,
}: {
  abrir: string;
  etiqueta: string;
  boton: string;
  obligatoria?: boolean;
  ocupado: boolean;
  enviar: (nota: string) => Promise<boolean>;
}) {
  const campo = useId();
  const [abierto, setAbierto] = useState(false);
  const [nota, setNota] = useState('');
  if (!abierto)
    return (
      <button type="button" className="boton suave" onClick={() => setAbierto(true)}>
        {abrir}
      </button>
    );
  return (
    <form
      className="con-nota"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await enviar(nota.trim())) setAbierto(false);
      }}
    >
      <b>{abrir}</b>
      <div className="campo">
        <label htmlFor={campo}>{etiqueta}</label>
        <input
          id={campo}
          autoFocus
          required={obligatoria}
          maxLength={1000}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
      </div>
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          {boton}
        </button>
        <button type="button" className="enlace" onClick={() => setAbierto(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
