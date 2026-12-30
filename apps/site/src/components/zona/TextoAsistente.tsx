import { Fragment, type ReactNode } from 'react';
import { Ir } from './contexto';

const TROZO = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
const EN_LA_ZONA = /^(?:(?:retos|proyectos)(?:\/[\da-f-]{36})?|pagos|perfil(?:\/reputacion)?|ayudas)$/;
const LICITACION = /^\/licitaciones(?:\/[\w-]+)?$/;

/** Solo hay enlaces a pantallas de la zona y a fichas de licitaciones: cualquier otro se queda en texto. */
function enLinea(texto: string): ReactNode[] {
  const partes: ReactNode[] = [];
  let desde = 0;
  for (const m of texto.matchAll(TROZO)) {
    const [entero, negrita, nombre = '', destino = ''] = m;
    partes.push(texto.slice(desde, m.index));
    if (negrita) partes.push(<b>{negrita}</b>);
    else if (EN_LA_ZONA.test(destino)) partes.push(<Ir a={destino}>{nombre}</Ir>);
    else if (LICITACION.test(destino)) partes.push(<Ir a={destino.slice(1)}>{nombre}</Ir>);
    else partes.push(nombre);
    desde = m.index + entero.length;
  }
  partes.push(texto.slice(desde));
  return partes.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}

/** Lo que escribe el asistente: párrafos, listas con guion, negrita y enlaces. Nunca HTML. */
export function TextoAsistente({ texto }: { texto: string }) {
  const bloques: { lista: boolean; lineas: string[] }[] = [];
  for (const linea of texto.split('\n').map((l) => l.trim())) {
    if (!linea) continue;
    const punto = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(linea);
    const ultimo = bloques.at(-1);
    if (punto && ultimo?.lista) ultimo.lineas.push(punto[1]!);
    else bloques.push({ lista: Boolean(punto), lineas: [punto?.[1] ?? linea] });
  }
  return bloques.map((b, i) =>
    b.lista ? (
      <ul key={i}>
        {b.lineas.map((l, j) => (
          <li key={j}>{enLinea(l)}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{enLinea(b.lineas[0]!)}</p>
    ),
  );
}
