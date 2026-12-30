import type { AltaProyecto, EmpresaPanel } from '@landu/contracts';
import { useState } from 'react';
import { leerLineas, LINEA_VACIA, LineasEntrega } from './LineasEntrega';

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
  const [lineas, setLineas] = useState([LINEA_VACIA]);
  const [error, setError] = useState('');
  if (!abierto)
    return (
      <button type="button" className="boton suave" onClick={() => setAbierto(true)}>
        Pasar un acuerdo ya hablado
      </button>
    );
  const pon = (c: Partial<typeof INICIAL>) => setF((x) => ({ ...x, ...c }));

  const cerrar = () => {
    setF(INICIAL);
    setLineas([LINEA_VACIA]);
    setError('');
    setAbierto(false);
  };

  async function enviar() {
    const entregas = leerLineas(lineas);
    if (typeof entregas === 'string') return setError(entregas);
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
      <LineasEntrega lineas={lineas} cambiar={setLineas} />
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
