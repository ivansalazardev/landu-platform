import { useId } from 'react';

/** Unas pocas opciones a la vista, de las que se elige una. */
export function Opciones<T extends string>({
  titulo,
  opciones,
  valor,
  cambiar,
}: {
  titulo: string;
  opciones: readonly (readonly [valor: T, texto: string])[];
  valor: T;
  cambiar: (v: T) => void;
}) {
  const grupo = useId();
  return (
    <fieldset className="opciones">
      <legend>{titulo}</legend>
      <div>
        {opciones.map(([v, texto]) => (
          <label key={v}>
            <input type="radio" name={grupo} checked={v === valor} onChange={() => cambiar(v)} />
            <span>{texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
