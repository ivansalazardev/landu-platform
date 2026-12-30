import type { AltaProyecto } from '@landu/contracts';
import { leerNumero } from '@landu/core';

export interface Linea {
  titulo: string;
  importe: string;
  vence: string;
  criterios: string;
}
export const LINEA_VACIA: Linea = { titulo: '', importe: '', vence: '', criterios: '' };

/** Euros escritos a la española, en céntimos. `null` si no es un importe. */
export function aCentimos(texto: string): number | null {
  const n = leerNumero(texto);
  return n === null ? null : Math.round(n * 100);
}
/** Las entregas listas para enviar o, si algo no cuadra, el motivo. */
export function leerLineas(lineas: Linea[]): AltaProyecto['entregas'] | string {
  const entregas = lineas.map((l) => ({
    titulo: l.titulo,
    importeCent: aCentimos(l.importe) ?? -1,
    vence: l.vence,
    criterios: l.criterios
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean),
  }));
  if (entregas.some((e) => e.importeCent < 0)) return 'Revisa los importes.';
  if (entregas.some((e, i) => i > 0 && entregas[i - 1]!.vence > e.vence)) return 'Las entregas van por orden de fecha.';
  return entregas;
}

export function LineasEntrega({ lineas, cambiar }: { lineas: Linea[]; cambiar: (l: Linea[]) => void }) {
  const linea = (i: number, c: Partial<Linea>) => cambiar(lineas.map((x, j) => (j === i ? { ...x, ...c } : x)));
  return (
    <>
      {lineas.map((l, i) => (
        <fieldset key={i} className="par linea">
          <legend>Entrega {i + 1}</legend>
          <div className="campo">
            <label htmlFor={`t${i}`}>Nombre</label>
            <input
              id={`t${i}`}
              required
              minLength={2}
              maxLength={160}
              value={l.titulo}
              onChange={(e) => linea(i, { titulo: e.target.value })}
            />
          </div>
          <div className="campo">
            <label htmlFor={`i${i}`}>Importe en euros, sin IVA</label>
            <input
              id={`i${i}`}
              required
              inputMode="decimal"
              value={l.importe}
              onChange={(e) => linea(i, { importe: e.target.value })}
            />
          </div>
          <div className="campo">
            <label htmlFor={`v${i}`}>Fecha</label>
            <input
              id={`v${i}`}
              required
              type="date"
              value={l.vence}
              onChange={(e) => linea(i, { vence: e.target.value })}
            />
          </div>
          {lineas.length > 1 ? (
            <button type="button" className="enlace quitar" onClick={() => cambiar(lineas.filter((_, j) => j !== i))}>
              Quitar esta entrega
            </button>
          ) : null}
          <div className="campo ancha">
            <label htmlFor={`c${i}`}>Se da por buena si (una condición por línea)</label>
            <textarea
              id={`c${i}`}
              required
              rows={3}
              value={l.criterios}
              onChange={(e) => linea(i, { criterios: e.target.value })}
            />
          </div>
        </fieldset>
      ))}
      <button type="button" className="enlace" onClick={() => cambiar([...lineas, LINEA_VACIA])}>
        Añadir otra entrega
      </button>
    </>
  );
}
