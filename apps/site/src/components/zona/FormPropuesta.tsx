import type { Borrador } from '@landu/contracts';
import type { Propuesta } from '@landu/core';
import { useEffect, useState } from 'react';
import { aCentimos, leerLineas, LINEA_VACIA, LineasEntrega, type Linea } from './LineasEntrega';

/** La que escribe el asistente: sin importes ni fechas, que los pone siempre la persona. */
export type Preparada = Extract<Borrador, { tipo: 'propuesta' }>;
const enEuros = (cent: number) => String(cent / 100).replace('.', ',');

export function FormPropuesta({
  previa,
  preparada,
  enviar,
  cancelar,
  ocupado,
  persona = false,
}: {
  previa?: Propuesta;
  preparada: Preparada | null;
  enviar: (p: Propuesta) => Promise<boolean>;
  cancelar: () => void;
  ocupado: boolean;
  /** Si el reto busca a una persona, habla de ti y no de vosotros. */
  persona?: boolean;
}) {
  const [f, setF] = useState({
    solucion: previa?.solucion ?? '',
    parecido: previa?.parecido ?? '',
    condiciones: previa?.condiciones ?? '',
    cuota: previa?.cuotaMesCent ? enEuros(previa.cuotaMesCent) : '',
  });
  const [lineas, setLineas] = useState<Linea[]>(
    previa?.entregas.map((e) => ({
      titulo: e.titulo,
      importe: enEuros(e.importeCent),
      vence: e.vence,
      criterios: e.criterios.join('\n'),
    })) ?? [LINEA_VACIA],
  );
  const [error, setError] = useState('');
  // Cambia los textos y respeta los importes y las fechas que ya estén puestos.
  useEffect(() => {
    if (!preparada) return;
    const { solucion, parecido, condiciones, entregas } = preparada;
    setF((f) => ({
      ...f,
      solucion,
      parecido: parecido || f.parecido,
      condiciones: condiciones || f.condiciones,
    }));
    setLineas((antes) =>
      entregas.map((e, i) => {
        const suya =
          antes.find((l) => l.titulo === e.titulo) ?? (antes.length === entregas.length ? antes[i] : undefined);
        return { ...(suya ?? LINEA_VACIA), titulo: e.titulo, criterios: e.criterios.join('\n') };
      }),
    );
  }, [preparada]);
  const area = (clave: 'solucion' | 'parecido' | 'condiciones', etiqueta: string, filas: number, maximo: number) => (
    <div className="campo">
      <label htmlFor={clave}>{etiqueta}</label>
      <textarea
        id={clave}
        rows={filas}
        maxLength={maximo}
        required={clave === 'solucion'}
        value={f[clave]}
        onChange={(e) => setF({ ...f, [clave]: e.target.value })}
      />
    </div>
  );
  return (
    <form
      className="caso"
      aria-label="Tu propuesta"
      onSubmit={async (e) => {
        e.preventDefault();
        const entregas = leerLineas(lineas);
        if (typeof entregas === 'string') return setError(entregas);
        const cuotaMesCent = f.cuota.trim() ? aCentimos(f.cuota) : 0;
        if (cuotaMesCent === null) return setError('Revisa la cuota al mes.');
        setError('');
        const { solucion, condiciones } = f;
        // Lo que no se ve no se manda.
        const parecido = persona ? '' : f.parecido;
        await enviar({ solucion, parecido, condiciones, cuotaMesCent, entregas });
      }}
    >
      {area(
        'solucion',
        persona ? 'Qué harías y cómo quedaría resuelto' : 'Qué haríais y cómo quedaría resuelto',
        6,
        6000,
      )}
      {persona ? null : area('parecido', 'Un trabajo parecido que hayáis hecho', 3, 3000)}
      <LineasEntrega lineas={lineas} cambiar={setLineas} />
      <div className="par">
        <div className="campo">
          <label htmlFor="cuota">Cuota al mes en euros, si la hay</label>
          <input
            id="cuota"
            inputMode="decimal"
            value={f.cuota}
            onChange={(e) => setF({ ...f, cuota: e.target.value })}
          />
        </div>
      </div>
      {area('condiciones', 'Condiciones: soporte, garantía, de quién es lo que se haga…', 4, 3000)}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="nota-pie">
        Si el cliente la elige, el acuerdo se escribe con estas mismas entregas, fechas e importes.
      </p>
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          Enviar a Landu
        </button>
        <button type="button" className="boton suave" onClick={cancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
