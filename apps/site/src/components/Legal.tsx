import type { ReactNode } from 'react';
import { fechaLarga } from '@/lib/formato';
import { CORREO, LEGALES_AL_DIA } from '@/lib/titular';
import { DatosEstructurados } from './DatosEstructurados';
import { Marco } from './Marco';

/** Una página de texto legal: qué es, de qué fecha y el contenido. */
export function Legal({
  titulo,
  entrada,
  fecha = LEGALES_AL_DIA,
  children,
}: {
  titulo: string;
  entrada: string;
  fecha?: string;
  children: ReactNode;
}) {
  return (
    <Marco>
      <DatosEstructurados datos={{ '@type': 'WebPage', name: titulo, description: entrada, dateModified: fecha }} />
      <article className="legal ancho">
        <h1>{titulo}</h1>
        <p className="entrada">{entrada}</p>
        <p className="legal-fecha">
          Última actualización: <time dateTime={fecha}>{fechaLarga(fecha)}</time>
        </p>
        {children}
      </article>
    </Marco>
  );
}

export const Correo = () => <a href={`mailto:${CORREO}`}>{CORREO}</a>;

/** La primera columna nombra la fila. Si no cabe, se desplaza sola y no la página. */
export function Tabla({ titulo, columnas, filas }: { titulo: string; columnas: string[]; filas: ReactNode[][] }) {
  return (
    <div className="legal-tabla" role="region" aria-label={titulo} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columnas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map(([primera, ...resto], i) => (
            <tr key={i}>
              <th scope="row">{primera}</th>
              {resto.map((celda, j) => (
                <td key={j}>{celda}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
