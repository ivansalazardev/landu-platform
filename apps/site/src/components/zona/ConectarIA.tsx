import type { ConexionZona } from '@landu/contracts';
import { useEffect, useState } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { fecha } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { Vacio } from './Piezas';

/** Cómo proponer ideas desde Claude o ChatGPT, y qué cuentas están conectadas. */
export function ConectarIA({ api, direccion, manda }: { api: ZonaApi; direccion: string; manda: boolean }) {
  const [lista, setLista] = useState<ConexionZona[] | null>(null);
  const [fallo, setFallo] = useState('');
  const [copiada, setCopiada] = useState(false);
  useEffect(() => {
    api.conexiones().then(setLista, () => setFallo('No hemos podido leer tus conexiones. Vuelve a cargar la página.'));
  }, [api]);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(direccion);
      setCopiada(true);
    } catch {
      setFallo('No se ha podido copiar. Selecciona la dirección y cópiala a mano.');
    }
  };
  return (
    <>
      <p>
        <Ir a="ideas">Todas las ideas</Ir>
      </p>
      <h1>Proponer desde Claude o ChatGPT</h1>
      <p className="entradilla">
        Si estás contestando un correo y se te ocurre un reto, díselo a tu asistente. Lo escribe y lo deja en Landu sin
        que cambies de ventana. También puede ofrecértelo él cuando le cuentes un problema que se repite.
      </p>
      {fallo ? (
        <p className="aviso mal" role="alert">
          {fallo}
        </p>
      ) : null}
      <section aria-label="La dirección" className="caso">
        <h2>La dirección de Landu</h2>
        <div className="acceso">
          <input readOnly aria-label="Dirección del conector" value={direccion} onFocus={(e) => e.target.select()} />
          <button type="button" className="boton suave" onClick={() => void copiar()}>
            {copiada ? 'Copiada' : 'Copiar'}
          </button>
          <span role="status" className="solo-lector">
            {copiada ? 'Dirección copiada' : ''}
          </span>
        </div>
        <div className="par">
          <div>
            <h3>En Claude</h3>
            <ol className="numerados">
              <li>
                Abre{' '}
                <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">
                  los conectores de Claude
                </a>
                .
              </li>
              <li>Pulsa «+», añade un conector personalizado y pega la dirección.</li>
              <li>Pulsa «Conectar» y acepta en la pantalla de Landu.</li>
            </ol>
          </div>
          <div>
            <h3>En ChatGPT</h3>
            <ol className="numerados">
              <li>
                Abre{' '}
                <a href="https://chatgpt.com/plugins" target="_blank" rel="noreferrer">
                  los complementos de ChatGPT
                </a>
                .
              </li>
              <li>Pulsa «+», añade un servidor MCP personalizado y pega la dirección.</li>
              <li>Acepta en la pantalla de Landu.</li>
            </ol>
          </div>
        </div>
        <p className="nota-pie">
          Si no te aparece la opción, puede que tu plan no la incluya o que la tenga que activar quien administra las
          cuentas de tu empresa.
        </p>
      </section>
      {manda ? (
        <section aria-label="Para toda la empresa" className="caso">
          <h2>Para toda la empresa</h2>
          <p>
            Si usáis Claude o ChatGPT con cuentas de empresa, quien las administra añade la dirección una sola vez y
            cada persona pulsa «Conectar». La guía le explica al asistente cuándo ofrecer un reto y cómo escribirlo sin
            datos confidenciales: se instala como «skill».
          </p>
          <div className="botones">
            <a className="boton suave" href={direccion.replace(/\/mcp$/, '/skill/landu.zip')} download>
              Descargar la guía
            </a>
            <a
              className="boton suave"
              href="https://claude.ai/admin-settings/connectors"
              target="_blank"
              rel="noreferrer"
            >
              Conectores de empresa en Claude
            </a>
          </div>
          <p className="nota-pie">
            Cada persona necesita acceso a Landu. <Ir a="ideas/equipo">Invita a tu equipo</Ir> antes.
          </p>
        </section>
      ) : null}
      <section aria-label="Tus conexiones">
        <h2>Tus conexiones</h2>
        {lista?.length ? (
          <ul className="lista tabla">
            {lista.map((c) => (
              <li key={c.id} className="fila">
                <span>
                  <b>{c.nombre}</b>
                  <span>
                    Desde el {fecha(c.desde)}. {c.usadaAt ? `Último uso, el ${fecha(c.usadaAt)}` : 'Sin usar todavía'}.
                  </span>
                </span>
                <button
                  type="button"
                  className="enlace"
                  onClick={async () => {
                    try {
                      setLista(await api.quitarConexion(c.id));
                    } catch {
                      setFallo('No se ha podido quitar. Prueba otra vez en un momento.');
                    }
                  }}
                >
                  Quitar<span className="solo-lector"> {c.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio>Todavía no has conectado ninguna cuenta.</Vacio>
        )}
        <p className="nota-pie">
          Una conexión solo puede proponer ideas en tu nombre y leer las tuyas. No ve retos, proyectos ni pagos.
        </p>
      </section>
    </>
  );
}
