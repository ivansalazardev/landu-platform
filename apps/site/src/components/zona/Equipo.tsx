import type { PersonasZona } from '@landu/contracts';
import type { Papel } from '@landu/core';
import { useEffect, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { Ir } from './contexto';

const PAPEL: Record<Papel, string> = { responsable: 'Responsable', equipo: 'Propone ideas' };

/** Quién entra por la empresa. Lo lleva ella misma, sin pasar por Landu. */
export function Equipo({ api }: { api: ZonaApi }) {
  const [d, setD] = useState<PersonasZona | null>(null);
  const [fallo, setFallo] = useState('');
  const [hecho, setHecho] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [quitar, setQuitar] = useState<string | null>(null);
  const [nueva, setNueva] = useState<{ nombre: string; correo: string; papel: Papel }>({
    nombre: '',
    correo: '',
    papel: 'equipo',
  });
  useEffect(() => {
    api.personas().then(setD, () => setFallo('No hemos podido leer tu equipo. Vuelve a cargar la página.'));
  }, [api]);
  const hacer = async (que: () => Promise<PersonasZona>, bien: string) => {
    setOcupado(true);
    setFallo('');
    setHecho('');
    try {
      setD(await que());
      setHecho(bien);
      return true;
    } catch (e) {
      setFallo((e instanceof ErrorZona && e.message) || 'No se ha podido guardar. Prueba otra vez en un momento.');
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const dominio = d?.dominio ?? d?.dominioPosible;
  return (
    <>
      <p>
        <Ir a="ideas">Todas las ideas</Ir>
      </p>
      <h1>Tu equipo</h1>
      <p className="entradilla">
        Quien propone solo ve sus ideas. Los responsables ven los retos, los proyectos y los pagos, y deciden qué se
        publica.
      </p>
      {fallo ? (
        <p className="aviso mal" role="alert">
          {fallo}
        </p>
      ) : null}
      {hecho ? (
        <p className="aviso bien" role="status">
          {hecho}
        </p>
      ) : null}
      {d && dominio ? (
        <section aria-label="Toda la empresa" className="caso">
          <h2>Que pueda proponer toda la empresa</h2>
          <p>
            {d.dominio
              ? `Activado. Cualquiera con un correo @${dominio} puede entrar en la web de Landu, escribir su correo y proponer ideas.`
              : `Cualquiera con un correo @${dominio} podrá entrar y proponer ideas, sin invitarle uno a uno. No verá nada más.`}
          </p>
          <div className="botones">
            <button
              type="button"
              className={d.dominio ? 'boton suave' : 'boton'}
              disabled={ocupado}
              onClick={() =>
                void hacer(
                  () => api.compartirDominio(!d.dominio),
                  d.dominio
                    ? 'Desactivado. Quien ya había entrado sigue teniendo acceso.'
                    : `Activado. Pásales la dirección ${location.origin}/entrar.`,
                )
              }
            >
              {d.dominio ? 'Desactivar' : `Activar para @${dominio}`}
            </button>
          </div>
        </section>
      ) : null}
      <section aria-label="Invitar">
        <h2>Invitar a una persona</h2>
        <form
          className="caso"
          onSubmit={async (e) => {
            e.preventDefault();
            const { correo } = nueva;
            if (
              await hacer(
                () => api.invitar(nueva),
                `${correo} queda invitado. Si no entra ya con otra empresa, le llega un enlace.`,
              )
            )
              setNueva({ nombre: '', correo: '', papel: 'equipo' });
          }}
        >
          <div className="par">
            <div className="campo">
              <label htmlFor="e-nombre">Nombre</label>
              <input
                id="e-nombre"
                required
                minLength={2}
                maxLength={120}
                value={nueva.nombre}
                onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="e-correo">Correo</label>
              <input
                id="e-correo"
                type="email"
                required
                maxLength={200}
                value={nueva.correo}
                onChange={(e) => setNueva({ ...nueva, correo: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="e-papel">Qué puede hacer</label>
              <select
                id="e-papel"
                value={nueva.papel}
                onChange={(e) => setNueva({ ...nueva, papel: e.target.value as Papel })}
              >
                <option value="equipo">Proponer ideas</option>
                <option value="responsable">Decidir, como tú</option>
              </select>
            </div>
          </div>
          <button type="submit" className="boton" disabled={ocupado || !d?.hayCorreo}>
            Invitar
          </button>
          {d && !d.hayCorreo ? <p className="nota-pie">Ahora mismo no podemos enviar correos.</p> : null}
        </form>
      </section>
      {d ? (
        <section aria-label="Personas con acceso">
          <h2>Personas con acceso</h2>
          <ul className="lista tabla">
            {d.personas.map((p) => (
              <li key={p.id} className="fila">
                <span>
                  <b>{p.nombre}</b>
                  <span>{p.correo}</span>
                  {p.pendiente ? <span>Todavía no ha entrado</span> : null}
                </span>
                {p.tu ? (
                  <span>{PAPEL[p.papel]} (tú)</span>
                ) : quitar === p.id ? (
                  <span className="botones">
                    <button
                      type="button"
                      className="enlace"
                      disabled={ocupado}
                      onClick={async () => {
                        await hacer(() => api.cambiarPersona(p.id, null), `${p.nombre} ya no tiene acceso.`);
                        setQuitar(null);
                      }}
                    >
                      Sí, quitar a {p.nombre}
                    </button>
                    <button type="button" className="enlace" onClick={() => setQuitar(null)}>
                      Cancelar
                    </button>
                  </span>
                ) : (
                  <span className="botones">
                    <span>{PAPEL[p.papel]}</span>
                    <button
                      type="button"
                      className="enlace"
                      disabled={ocupado}
                      onClick={() =>
                        void hacer(
                          () => api.cambiarPersona(p.id, p.papel === 'equipo' ? 'responsable' : 'equipo'),
                          p.papel === 'equipo' ? `${p.nombre} ya puede decidir.` : `${p.nombre} solo puede proponer.`,
                        )
                      }
                    >
                      {p.papel === 'equipo' ? 'Hacer responsable' : 'Que solo proponga'}
                      <span className="solo-lector">: {p.nombre}</span>
                    </button>
                    <button type="button" className="enlace" onClick={() => setQuitar(p.id)}>
                      Quitar<span className="solo-lector"> a {p.nombre}</span>
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
