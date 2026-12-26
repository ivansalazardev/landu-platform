import type { AltaProyecto, EmpresaPanel } from '@landu/contracts';
import { leerNumero } from '@landu/core';
import { useState } from 'react';

interface Linea {
  titulo: string;
  importe: string;
  vence: string;
  criterios: string;
}
const VACIA: Linea = { titulo: '', importe: '', vence: '', criterios: '' };
const INICIAL = { titulo: '', resumen: '', condiciones: '', clienteId: '', proveedorId: '' };

/** Pasa a la plataforma un acuerdo ya hablado. Empieza cuando lo aceptan los dos. */
export function NuevoProyecto({
  empresas,
  crear,
  ocupado,
}: {
  empresas: EmpresaPanel[];
  crear: (a: AltaProyecto) => Promise<boolean>;
  ocupado: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState(INICIAL);
  const [lineas, setLineas] = useState([VACIA]);
  const [error, setError] = useState('');
  if (!abierto)
    return (
      <button type="button" className="boton suave" onClick={() => setAbierto(true)}>
        Nuevo proyecto
      </button>
    );
  const pon = (c: Partial<typeof INICIAL>) => setF((x) => ({ ...x, ...c }));
  const linea = (i: number, c: Partial<Linea>) => setLineas((l) => l.map((x, j) => (j === i ? { ...x, ...c } : x)));

  const cerrar = () => {
    setF(INICIAL);
    setLineas([VACIA]);
    setError('');
    setAbierto(false);
  };

  async function enviar() {
    const entregas = lineas.map((l) => ({
      titulo: l.titulo,
      importeCent: Math.round((leerNumero(l.importe) ?? NaN) * 100),
      vence: l.vence,
      criterios: l.criterios
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean),
    }));
    if (entregas.some((e) => !Number.isFinite(e.importeCent))) return setError('Revisa los importes.');
    if (entregas.some((e, i) => i > 0 && entregas[i - 1]!.vence > e.vence))
      return setError('Las entregas van por orden de fecha.');
    setError('');
    if (await crear({ ...f, entregas })) cerrar();
  }

  const empresa = (campo: 'clienteId' | 'proveedorId', parte: 'cliente' | 'proveedor', nombre: string) => (
    <div className="campo">
      <label htmlFor={campo}>{nombre}</label>
      <select id={campo} required value={f[campo]} onChange={(e) => pon({ [campo]: e.target.value })}>
        <option value="">Elige una empresa</option>
        {empresas
          .filter((e) => e.parte === parte)
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
      </select>
    </div>
  );

  return (
    <form
      className="caso"
      onSubmit={(e) => {
        e.preventDefault();
        void enviar();
      }}
    >
      <h3>Nuevo proyecto</h3>
      <div className="par">
        {empresa('clienteId', 'cliente', 'Cliente')}
        {empresa('proveedorId', 'proveedor', 'Proveedor')}
      </div>
      <div className="campo">
        <label htmlFor="titulo">Título</label>
        <input
          id="titulo"
          required
          minLength={3}
          maxLength={160}
          value={f.titulo}
          onChange={(e) => pon({ titulo: e.target.value })}
        />
      </div>
      <div className="campo">
        <label htmlFor="resumen">Qué se quiere resolver</label>
        <textarea
          id="resumen"
          rows={2}
          maxLength={2000}
          value={f.resumen}
          onChange={(e) => pon({ resumen: e.target.value })}
        />
      </div>
      <div className="campo">
        <label htmlFor="condiciones">Condiciones (soporte, propiedad, confidencialidad…)</label>
        <textarea
          id="condiciones"
          rows={3}
          maxLength={4000}
          value={f.condiciones}
          onChange={(e) => pon({ condiciones: e.target.value })}
        />
      </div>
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
            <label htmlFor={`i${i}`}>Importe en euros</label>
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
            <button
              type="button"
              className="enlace quitar"
              onClick={() => setLineas((l) => l.filter((_, j) => j !== i))}
            >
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
      <button type="button" className="enlace" onClick={() => setLineas((l) => [...l, VACIA])}>
        Añadir otra entrega
      </button>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          Crear el proyecto
        </button>
        <button type="button" className="boton suave" onClick={cerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
