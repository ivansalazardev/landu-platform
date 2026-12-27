import { PerfilSchema } from '@landu/contracts';
import type { PerfilProveedor } from '@landu/core';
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
  const [p, setP] = useState(() => (perfil ? { ...perfil, anos: String(perfil.anos) } : PERFIL_VACIO));
  const [abierto, setAbierto] = useState(!perfil);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  if (!abierto && perfil)
    return (
      <p className="fila mi-perfil">
        <span>Te llegan los retos que encajan contigo: {resumenPerfil(perfil)}.</span>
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
        const bien = PerfilSchema.safeParse(leerPerfil(p));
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
