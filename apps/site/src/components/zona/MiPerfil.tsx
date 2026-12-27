import { CASOS_MAX, PerfilSchema } from '@landu/contracts';
import type { Caso, PerfilProveedor } from '@landu/core';
import { useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { resumenPerfil } from '@/lib/zona-textos';
import { CamposPerfil, leerPerfil, PERFIL_VACIO } from './CamposPerfil';

/** Lo que el proveedor cuenta de sí mismo para que le lleguen los retos que le encajan. */
export function MiPerfil({
  perfil,
  api,
  alGuardar,
}: {
  perfil: PerfilProveedor | null;
  api: ZonaApi;
  alGuardar: () => void;
}) {
  const [p, setP] = useState(() => {
    if (!perfil) return PERFIL_VACIO;
    const { ofrece, tipo, provincia, trabajo, anos } = perfil;
    return { ofrece, tipo, provincia, trabajo, anos: String(anos) };
  });
  const [sabe, setSabe] = useState(perfil?.habilidades.join(', ') ?? '');
  const [casos, setCasos] = useState<Caso[]>(perfil?.casos ?? []);
  const deCaso = (n: number, k: keyof Caso, v: string) =>
    setCasos(casos.map((c, i) => (i === n ? { ...c, [k]: v } : c)));
  const [abierto, setAbierto] = useState(!perfil);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  if (!abierto && perfil)
    return (
      <p className="fila mi-perfil">
        <span>
          Te llegan los retos que encajan contigo: {resumenPerfil(perfil)}.
          {perfil.casos.length ? '' : ' Añade casos que hayas resuelto: es lo primero que mira un cliente.'}
        </span>
        <button type="button" className="enlace" onClick={() => setAbierto(true)}>
          Cambiarlo
        </button>
      </p>
    );
  return (
    <form
      className="caso"
      aria-label="Tu perfil"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const bien = PerfilSchema.safeParse({
          ...leerPerfil(p),
          habilidades: sabe
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
          casos: casos.filter((c) => c.problema.trim() || c.solucion.trim()),
        });
        setErrores(
          bien.success ? {} : Object.fromEntries(bien.error.issues.map((x) => [String(x.path[0]), x.message])),
        );
        if (!bien.success) return;
        setOcupado(true);
        setFallo('');
        try {
          await api.guardarPerfil(bien.data);
          setAbierto(false);
          alGuardar();
        } catch (x) {
          setFallo((x instanceof ErrorZona && x.message) || 'No se ha podido guardar. Prueba otra vez en un momento.');
        } finally {
          setOcupado(false);
        }
      }}
    >
      <h2>{perfil ? 'Tu perfil' : 'Completa tu perfil para ver más retos'}</h2>
      <p>Cada cliente elige a qué proveedores les llega su reto. Con esto sabemos cuáles encajan contigo.</p>
      <CamposPerfil id="perfil" p={p} cambiar={(k, v) => setP({ ...p, [k]: v })} errores={errores} />
      <div className="campo">
        <label htmlFor="perfil-habilidades">Qué sabes hacer, separado por comas</label>
        <input
          id="perfil-habilidades"
          maxLength={1200}
          value={sabe}
          onChange={(e) => setSabe(e.target.value)}
          {...(errores.habilidades ? { 'aria-invalid': true, 'aria-describedby': 'perfil-habilidades-error' } : {})}
        />
        {errores.habilidades ? (
          <p className="error" id="perfil-habilidades-error">
            {errores.habilidades}
          </p>
        ) : null}
      </div>
      <fieldset className="prueba">
        <legend>Casos que has resuelto</legend>
        <p>
          Con ellos te encontramos cuando alguien tiene un problema parecido, y los ve el cliente si te presentas a un
          reto que busca a una persona. Sin nombres de clientes.
        </p>
        {casos.map((c, i) => (
          <div key={i} className="un-caso">
            <div className="campo">
              <label htmlFor={`caso-${i}-p`}>Qué pasaba (caso {i + 1})</label>
              <input
                id={`caso-${i}-p`}
                maxLength={300}
                value={c.problema}
                onChange={(e) => deCaso(i, 'problema', e.target.value)}
              />
            </div>
            <div className="campo">
              <label htmlFor={`caso-${i}-s`}>Qué hiciste y cómo quedó (caso {i + 1})</label>
              <textarea
                id={`caso-${i}-s`}
                rows={3}
                maxLength={1000}
                value={c.solucion}
                onChange={(e) => deCaso(i, 'solucion', e.target.value)}
              />
            </div>
            <button type="button" className="enlace" onClick={() => setCasos(casos.filter((_, n) => n !== i))}>
              Quitar el caso {i + 1}
            </button>
          </div>
        ))}
        {errores.casos ? <p className="error">{errores.casos}</p> : null}
        {casos.length < CASOS_MAX ? (
          <button
            type="button"
            className="boton suave"
            onClick={() => setCasos([...casos, { problema: '', solucion: '' }])}
          >
            Añadir un caso
          </button>
        ) : null}
      </fieldset>
      {fallo ? (
        <p className="aviso mal" role="alert">
          {fallo}
        </p>
      ) : null}
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          Guardar mi perfil
        </button>
        {perfil ? (
          <button type="button" className="boton suave" onClick={() => setAbierto(false)}>
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  );
}
