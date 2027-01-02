import type { CSSProperties } from 'react';
import type { Muestra } from '@/lib/soluciones';

const tras = (s: number) => ({ animationDelay: `${s}s` }) as CSSProperties;

function Pasos({ m }: { m: Extract<Muestra, { tipo: 'pasos' }> }) {
  return (
    <div className="demo agentes">
      <p className="correo">
        <span>{m.llega}</span>
        {m.mensaje}
      </p>
      <ol>
        {m.pasos.map(([quien, hace], i) => (
          <li key={quien} style={tras(0.5 + i * 0.7)}>
            <b>{quien}</b>
            {hace}
          </li>
        ))}
      </ol>
      <p className="duda" style={tras(2.7)}>
        {m.duda}
      </p>
    </div>
  );
}

function Tabla({ m }: { m: Extract<Muestra, { tipo: 'tabla' }> }) {
  const [primera, ...otras] = m.pestanas;
  return (
    <div className="demo erp">
      <div className="ventana">
        <p>
          <b>{primera}</b>
          {otras.map((p) => (
            <span key={p}>{p}</span>
          ))}
        </p>
        <table>
          <thead>
            <tr>
              {m.columnas.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.filas.map(([nombre, ...datos], i) => (
              <tr key={nombre} className={i ? undefined : 'nuevo'}>
                <th scope="row">{nombre}</th>
                {datos.map((d, j) => (
                  <td key={m.columnas[j + 1]}>
                    <span style={i ? undefined : tras(1 + j * 0.7)}>{d}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="remate" style={tras(2.3)}>
        <b>{m.remate[0]}</b> {m.remate[1]}
      </p>
    </div>
  );
}

function Movil() {
  return (
    <div className="demo partes">
      <div className="movil">
        <b>Parte de trabajo</b>
        <span>Caldera, calle Mayor 12</span>
        <svg viewBox="0 0 150 66" className="foto" role="img" aria-label="Foto de la avería">
          <rect width="150" height="66" rx="5" />
          <path d="M42 14h38v42H42zM52 24h18M61 34v10M80 46h40M108 46V22" />
          <circle cx="108" cy="46" r="7" />
        </svg>
        <span className="firma">
          Firma del cliente
          <svg viewBox="0 0 150 30" aria-hidden="true">
            <path
              d="M12 22C22 2 32 2 28 18S44 6 52 14s10 8 18-2 12 12 22 4 18-8 34-2"
              pathLength={1}
              style={tras(0.5)}
            />
          </svg>
        </span>
        <em>Enviar</em>
      </div>
      <ol className="oficina">
        <li style={tras(1.7)}>
          <b>Llega a la oficina</b>
          Parte 318, con foto y firma
        </li>
        <li style={tras(2.1)}>
          <b>Descuenta el material</b>
          Una válvula menos en la furgoneta
        </li>
        <li style={tras(2.5)}>
          <b>Prepara la factura</b>
          Lista para revisar y enviar
        </li>
      </ol>
    </div>
  );
}

/** Cómo se vería funcionando, con datos inventados. */
export function Demo({ de: m }: { de: Muestra }) {
  if (m.tipo === 'pasos') return <Pasos m={m} />;
  if (m.tipo === 'tabla') return <Tabla m={m} />;
  return <Movil />;
}
