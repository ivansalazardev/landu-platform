import type { DatosEmpresa } from '@landu/contracts';
import { useMemo, useState } from 'react';
import { ayudasPara, SIN_CONFIRMAR } from '@/lib/ayudas';
import { PROVINCIAS, SECTORES } from '@/lib/problemas';
import { cuantos, fecha } from '@/lib/zona-textos';
import { Marca, Vacio } from './Piezas';

export function Ayudas({ empresa }: { empresa: DatosEmpresa | null }) {
  const [provincia, setProvincia] = useState(empresa?.provincia ?? '');
  const [sector, setSector] = useState<string>(empresa?.sector ?? '');
  const lista = useMemo(
    () => ayudasPara(provincia, sector, new Date().toISOString().slice(0, 10)),
    [provincia, sector],
  );
  const cerradas = lista.filter((a) => a.aviso === 'cerrada').length;
  return (
    <>
      <h1>Ayudas</h1>
      <p className="entradilla">
        Pídelas antes de aceptar un acuerdo: en varias, firmar primero con el proveedor hace perder la ayuda.
      </p>
      <div className="par">
        <div className="campo">
          <label htmlFor="provincia">Provincia</label>
          <select id="provincia" value={provincia} onChange={(e) => setProvincia(e.target.value)}>
            <option value="">Solo las de toda España</option>
            {PROVINCIAS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="sector">Sector</label>
          <select id="sector" value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">Cualquiera</option>
            {SECTORES.map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p role="status">
        {cuantos(lista.length - cerradas, 'ayuda', 'ayudas')}
        {cerradas ? ` y ${cuantos(cerradas, 'cerrada', 'cerradas')} por ahora` : ''}
      </p>
      {lista.length ? (
        <ul className="tramites">
          {lista.map((a) => (
            <li key={a.nombre}>
              <span className="fila">
                <b className="titulo">{a.nombre}</b>
                {a.aviso === 'cerrada' ? <Marca tono="ojo">Cerrada</Marca> : null}
                <Marca tono={a.confirmada ? 'bien' : 'ojo'}>{a.confirmada ? 'Fuente oficial' : 'Sin confirmar'}</Marca>
              </span>
              <p>{a.nota.replace(` ${SIN_CONFIRMAR}`, '')}</p>
              <span className="fila">
                <a href={a.enlace}>Ver la información original</a>
                <span>Comprobada el {fecha(a.comprobada)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Vacio>No tenemos ninguna con esos datos.</Vacio>
      )}
      <p className="nota-pie">Manda la convocatoria oficial.</p>
    </>
  );
}
