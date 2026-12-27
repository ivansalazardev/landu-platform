import { useState } from 'react';
import { Icono } from './Piezas';

/** Lo que se tarda en contar un reto: una frase. El resto lo escribe el asistente o, sin él, se completa a mano. */
export function ContarReto({
  equipo,
  asistente,
  contar,
}: {
  equipo: boolean;
  asistente: boolean;
  contar: (texto: string) => void;
}) {
  const [texto, setTexto] = useState('');
  return (
    <form
      className="contar"
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim()) return;
        contar(texto.trim());
        setTexto('');
      }}
    >
      <label htmlFor="contar-reto">¿Qué os está costando tiempo o dinero?</label>
      <textarea
        id="contar-reto"
        rows={2}
        maxLength={1800}
        required
        placeholder="Por ejemplo: copiamos los partes de trabajo a mano y siempre hay errores"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <div className="fila">
        <button type="submit" className="boton">
          {asistente ? <Icono de="destello" /> : null}
          {asistente ? 'Escribir el reto por mí' : 'Seguir'}
        </button>
        <span>
          {asistente ? 'Con una frase basta. Lo revisas antes de enviarlo.' : 'Con una frase basta para empezar.'}
          {equipo ? ' Después lo ve un responsable de tu empresa.' : ''}
        </span>
      </div>
    </form>
  );
}
