import type { DatosEmpresa as Datos } from '@landu/contracts';
import { useState } from 'react';
import { ayudasPara } from '@/lib/ayudas';
import { PROVINCIAS, SECTORES } from '@/lib/problemas';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos } from '@/lib/zona-textos';
import { Titular } from './Ayuda';
import { Ir } from './contexto';
import { Icono } from './Piezas';

/** Lo que un cliente cuenta de su empresa. Un proveedor no lo ve. */
export function DatosEmpresa({
  datos,
  api,
  alGuardar,
}: {
  datos: Datos | null;
  api: ZonaApi;
  alGuardar: () => Promise<unknown>;
}) {
  const [abierto, setAbierto] = useState(!datos);
  const [d, setD] = useState<Datos>(datos ?? { sector: '', provincia: '' });
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const ayudas = ayudasPara(d.provincia, d.sector, new Date().toISOString().slice(0, 10)).filter(
    (a) => a.aviso !== 'cerrada',
  ).length;
  return (
    <section aria-label="Tu empresa" className="caso">
      <div className="fila">
        <Titular
          nivel={2}
          ayuda="Solo lo veis vosotros y Landu. Sirve para enseñaros las ayudas públicas que os tocan."
        >
          Tu empresa
        </Titular>
        {abierto ? null : (
          <button type="button" className="enlace" onClick={() => setAbierto(true)}>
            Cambiar
          </button>
        )}
      </div>
      {abierto ? (
        <form
          aria-label="Datos de tu empresa"
          onSubmit={async (e) => {
            e.preventDefault();
            setOcupado(true);
            setFallo('');
            try {
              await api.guardarDatos(d);
              await alGuardar();
              setAbierto(false);
            } catch (x) {
              setFallo(
                (x instanceof ErrorZona && x.message) || 'No se ha podido guardar. Prueba otra vez en un momento.',
              );
            } finally {
              setOcupado(false);
            }
          }}
        >
          <div className="par">
            <div className="campo">
              <label htmlFor="empresa-sector">Sector</label>
              <select
                id="empresa-sector"
                required
                value={d.sector}
                onChange={(e) => setD({ ...d, sector: e.target.value as Datos['sector'] })}
              >
                <option value="">Elige un sector</option>
                {SECTORES.map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="empresa-provincia">Provincia</label>
              <select
                id="empresa-provincia"
                required
                value={d.provincia}
                onChange={(e) => setD({ ...d, provincia: e.target.value })}
              >
                <option value="">Elige una provincia</option>
                {PROVINCIAS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          {fallo ? (
            <p className="aviso mal" role="alert">
              {fallo}
            </p>
          ) : null}
          <div className="botones">
            <button type="submit" className="boton" disabled={ocupado}>
              Guardar
            </button>
            {datos ? (
              <button
                type="button"
                className="boton suave"
                onClick={() => {
                  setD(datos);
                  setAbierto(false);
                }}
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        <>
          <dl className="datos-empresa">
            <div>
              <Icono de="edificio" />
              <dt>Sector</dt>
              <dd>{SECTORES.find(([v]) => v === d.sector)?.[1] ?? 'Sin decir'}</dd>
            </div>
            <div>
              <Icono de="brujula" />
              <dt>Provincia</dt>
              <dd>{d.provincia || 'Sin decir'}</dd>
            </div>
          </dl>
          <Ir a="ayudas" className="llevar">
            <Icono de="manos" />
            {cuantos(ayudas, 'ayuda pública', 'ayudas públicas')} para vosotros
          </Ir>
        </>
      )}
    </section>
  );
}
