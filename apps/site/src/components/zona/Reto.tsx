import type { RetoAbierto } from '@landu/contracts';
import type { AccionReto, Parte, RetoZona } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { condiciones, fecha, peso, SITUACION } from '@/lib/zona-textos';
import { resumirReto } from '@landu/core';
import { CamposCriterios } from './CamposCriterios';
import { CharlaReto } from './CharlaReto';
import { Comparar } from './Comparar';
import { Ir, type HacerReto } from './contexto';
import { EnviarTexto } from './EnviarTexto';
import { FormPropuesta, type Preparada } from './FormPropuesta';
import { Marca, MarcaTop } from './Piezas';
import { VerPropuesta } from './VerPropuesta';

export function Reto({
  api,
  id,
  parte,
  ir,
  alCambiar,
  recarga,
  preparada,
  alUsarla,
}: {
  api: ZonaApi;
  id: string;
  parte: Parte;
  ir: (ruta: string) => void;
  alCambiar: () => Promise<void>;
  recarga: number;
  /** La que ha dejado escrita el asistente para este reto. */
  preparada: Preparada | null;
  alUsarla: () => void;
}) {
  const [z, setZ] = useState<RetoAbierto | null>(null);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setZ(await api.reto(id));
    } catch (e) {
      setAviso(
        e instanceof ErrorZona && (e.estado === 404 || e.estado === 400)
          ? 'Este reto ya no está disponible.'
          : 'No se ha podido abrir el reto. Recarga la página para probar otra vez.',
      );
    }
  }, [api, id]);
  useEffect(() => void cargar(), [cargar, recarga]);

  async function hacer(a: AccionReto): Promise<boolean> {
    setOcupado(true);
    setAviso('');
    try {
      const nuevo = await api.actuarReto(id, a);
      setZ(nuevo);
      await alCambiar();
      if (a.tipo === 'elegir') ir(`proyectos/${nuevo.reto.proyectoId}/acuerdo`);
      return true;
    } catch (e) {
      const estado = e instanceof ErrorZona ? e.estado : 0;
      if (estado === 409) await cargar();
      else if (estado === 401) await alCambiar();
      setAviso(
        (e instanceof ErrorZona && e.message) ||
          (estado === 400
            ? 'Hay algún dato sin rellenar o demasiado largo. Revísalo.'
            : 'No se ha podido guardar. Prueba otra vez en un momento.'),
      );
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const error = aviso ? (
    <p className="aviso mal" role="alert">
      {aviso}
    </p>
  ) : null;
  if (!z) return error ?? <p role="status">Abriendo el reto…</p>;
  const { reto: r } = z;
  const [texto, tono] = SITUACION[resumirReto(r, parte, new Date()).situacion];
  const props = { z, api, hacer, ocupado, error };
  return (
    <>
      <p className="migas">
        <Ir a="retos">Retos</Ir>
      </p>
      <h1>{r.titulo}</h1>
      <div className="con-quien">
        <Marca tono={tono}>{texto}</Marca>
        {r.estado === 'abierto' || r.estado === 'borrador' ? (
          <span>Propuestas hasta el {fecha(r.proponerAntes)}</span>
        ) : null}
        {r.proyectoId ? <Ir a={`proyectos/${r.proyectoId}`}>Abrir el proyecto</Ir> : null}
      </div>
      {parte === 'cliente' ? (
        <DelCliente {...props} />
      ) : (
        <DelProveedor {...props} preparada={preparada} alUsarla={alUsarla} />
      )}
    </>
  );
}

/** Lo mismo que ven los proveedores, también cuando la mira el cliente. */
function Ficha({ z, api }: { z: RetoAbierto; api: ZonaApi }) {
  const { reto: r, archivos } = z;
  return (
    <section aria-label="La ficha" className="ficha-reto">
      <dl>
        {(
          [
            ['Sector', r.sector],
            ['Zona', r.zona],
            ['Presupuesto', r.presupuesto],
            // Las provincias dirían dónde está el cliente.
            ...condiciones({ ...r.criterios, provincias: [] }),
          ] as [string, string][]
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v || 'Por definir'}</dd>
          </div>
        ))}
      </dl>
      <h2>Qué se quiere resolver</h2>
      <p className="con-saltos">{r.descripcion}</p>
      {r.alcance ? (
        <>
          <h2>Lo que conviene saber</h2>
          <p className="con-saltos">{r.alcance}</p>
        </>
      ) : null}
      {r.requisitos ? (
        <>
          <h2>Qué tienes que cumplir</h2>
          <p className="con-saltos">{r.requisitos}</p>
        </>
      ) : null}
      {archivos.length ? (
        <>
          <h2>Archivos</h2>
          <ul className="archivos">
            {archivos.map((a) => (
              <li key={a.id}>
                <span>
                  <a href={api.urlArchivo(a.id)} target="_blank" rel="noreferrer">
                    {a.nombre}
                  </a>
                  <span>{peso(a.bytes)}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

interface Props {
  z: RetoAbierto;
  api: ZonaApi;
  hacer: HacerReto;
  ocupado: boolean;
  error: React.ReactNode;
}

function DelCliente({ z, api, hacer, ocupado, error }: Props) {
  const { reto: r } = z;
  // Lo elegido sin guardar no se publicaría.
  const [sinGuardar, setSinGuardar] = useState(false);
  if (r.estado === 'borrador')
    return (
      <>
        <p className="entradilla">
          Esto es lo único que verán los proveedores. No dice de qué empresa es. Si algo no está bien, escríbenos abajo
          antes de publicarlo.
        </p>
        <Ficha z={z} api={api} />
        <AQuien
          key={JSON.stringify(r.criterios) + r.paraTodos}
          r={r}
          hacer={hacer}
          ocupado={ocupado}
          alTocar={setSinGuardar}
        />
        {error}
        {sinGuardar ? <p className="nota-pie">Guarda antes a quién le llega.</p> : null}
        <div className="botones">
          <button
            type="button"
            className="boton"
            disabled={ocupado || sinGuardar}
            onClick={() => void hacer({ tipo: 'publicar', version: r.version })}
          >
            Publicar sin el nombre de mi empresa
          </button>
        </div>
        <ConLandu r={r} hacer={hacer} ocupado={ocupado} />
      </>
    );
  return (
    <>
      {error}
      {r.estado === 'cerrado' && r.motivoCierre ? (
        <div className="salida">
          <b>Por qué se cerró</b>
          <p className="con-saltos">{r.motivoCierre}</p>
        </div>
      ) : null}
      <Comparar z={z} hacer={hacer} ocupado={ocupado} />
      <details className="caso">
        <summary>
          <b>La ficha que ven los proveedores</b>
        </summary>
        <Ficha z={z} api={api} />
      </details>
      {r.estado === 'abierto' ? (
        <AQuien key={JSON.stringify(r.criterios) + r.paraTodos} r={r} hacer={hacer} ocupado={ocupado} />
      ) : null}
      <ConLandu r={r} hacer={hacer} ocupado={ocupado} />
      {r.estado === 'abierto' ? <Cerrar hacer={hacer} ocupado={ocupado} /> : null}
    </>
  );
}

/** A quién le llega. El cliente lo puede cambiar mientras el reto está abierto. */
function AQuien({
  r,
  hacer,
  ocupado,
  alTocar,
}: {
  r: RetoZona;
  hacer: HacerReto;
  ocupado: boolean;
  alTocar?: (sinGuardar: boolean) => void;
}) {
  const [criterios, setCriterios] = useState(r.criterios);
  const [paraTodos, setParaTodos] = useState(r.paraTodos);
  const cambiado = paraTodos !== r.paraTodos || JSON.stringify(criterios) !== JSON.stringify(r.criterios);
  useEffect(() => alTocar?.(cambiado), [alTocar, cambiado]);
  const elegidos = condiciones(r.criterios).map(([k, v]) => `${k}: ${v.toLowerCase()}`);
  return (
    <details className="caso">
      <summary>
        <b>A quién le llega</b>
        <span>
          {r.paraTodos ? 'A todos los proveedores que encajen' : 'Solo a los que se inviten'}. {elegidos.join('. ')}
        </span>
      </summary>
      <form
        className="enviar-texto"
        onSubmit={(e) => {
          e.preventDefault();
          void hacer({ tipo: 'configurar', criterios, paraTodos });
        }}
      >
        <CamposCriterios c={criterios} cambiar={setCriterios} paraTodos={paraTodos} cambiarParaTodos={setParaTodos} />
        {r.estado === 'abierto' ? (
          <p className="nota-pie">Quien ya está invitado o ha mandado una propuesta la conserva.</p>
        ) : null}
        <button type="submit" className="boton suave" disabled={ocupado || !cambiado}>
          Guardar a quién le llega
        </button>
      </form>
    </details>
  );
}

function ConLandu({ r, hacer, ocupado }: { r: RetoZona; hacer: HacerReto; ocupado: boolean }) {
  return (
    <section aria-label="Hablar con Landu" className="estrecha">
      <h2>Hablar con Landu</h2>
      <CharlaReto
        r={r}
        hilo={null}
        parte="cliente"
        etiqueta="Tu mensaje para Landu"
        enviar={(texto) => hacer({ tipo: 'mensaje', candidaturaId: null, texto })}
        ocupado={ocupado}
      />
    </section>
  );
}

function Cerrar({ hacer, ocupado }: { hacer: HacerReto; ocupado: boolean }) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto)
    return (
      <p>
        <button type="button" className="enlace" onClick={() => setAbierto(true)}>
          Cerrar este reto sin elegir
        </button>
      </p>
    );
  return (
    <EnviarTexto
      etiqueta="Por qué lo cierras (lo leen Landu y tu equipo)"
      boton="Cerrar el reto"
      suave
      maximo={1000}
      ocupado={ocupado}
      enviar={(motivo) => hacer({ tipo: 'cerrar', motivo })}
    />
  );
}

function DelProveedor({
  z,
  api,
  hacer,
  ocupado,
  error,
  preparada,
  alUsarla,
}: Props & { preparada: Preparada | null; alUsarla: () => void }) {
  const { reto: r } = z;
  const [abre, setAbre] = useState<'propuesta' | 'no' | null>(null);
  const formulario = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!preparada) return;
    setAbre('propuesta');
    requestAnimationFrame(() => formulario.current?.scrollIntoView({ block: 'start' }));
  }, [preparada]);
  const cerrar = () => {
    setAbre(null);
    alUsarla();
  };
  const mia = r.candidaturas[0];
  const ultima = mia?.propuestas.at(-1);
  const e = ultima?.evaluacion;
  const elegido = r.elegidaId !== null;
  // También con el plazo de proponer terminado.
  const puedeIrse = r.estado === 'abierto' && mia && !mia.rechazo && e?.resultado !== 'descartada';
  return (
    <>
      <div className="con-quien quien-es">
        <b>{r.cliente.nombre}</b>
        {z.clienteTop ? <MarcaTop /> : null}
      </div>
      {elegido ? null : (
        <p className="nota-pie">
          Landu revisa tu propuesta y se la pasa al cliente. Sabrás qué empresa es si elige la tuya.
        </p>
      )}
      <Ficha z={z} api={api} />
      {ultima ? (
        <section aria-label="Tu propuesta">
          <h2>Tu propuesta</h2>
          {e && e.resultado !== 'presentada' ? (
            <div className="salida">
              <b>{e.resultado === 'devuelta' ? 'Landu te pide cambios' : 'Landu no la presenta al cliente'}</b>
              <p className="con-saltos">{e.motivo}</p>
            </div>
          ) : null}
          {abre === 'propuesta' ? null : <VerPropuesta p={ultima} />}
        </section>
      ) : null}
      {error}
      {abre === 'propuesta' ? (
        <div ref={formulario}>
          <FormPropuesta
            previa={ultima}
            preparada={preparada}
            ocupado={ocupado}
            cancelar={cerrar}
            enviar={async (propuesta) => {
              const bien = await hacer({ tipo: 'proponer', propuesta });
              if (bien) cerrar();
              return bien;
            }}
          />
        </div>
      ) : null}
      {abre === 'no' ? (
        <EnviarTexto
          etiqueta="Por qué no te encaja (solo lo lee Landu)"
          boton="No participar"
          suave
          maximo={1000}
          ocupado={ocupado}
          enviar={async (motivo) => {
            const bien = await hacer({ tipo: 'rechazar', motivo });
            if (bien) setAbre(null);
            return bien;
          }}
        />
      ) : null}
      {(z.puedeProponer || puedeIrse) && abre === null ? (
        <div className="botones">
          {z.puedeProponer ? (
            <button type="button" className={ultima ? 'boton suave' : 'boton'} onClick={() => setAbre('propuesta')}>
              {ultima ? 'Enviar otra versión' : 'Preparar una propuesta'}
            </button>
          ) : null}
          {puedeIrse ? (
            <button type="button" className="boton suave" onClick={() => setAbre('no')}>
              {ultima ? 'Retirarme' : 'No me encaja'}
            </button>
          ) : null}
        </div>
      ) : null}
      {r.estado === 'abierto' || mia ? (
        <section aria-label="Preguntas al cliente" className="estrecha">
          <h2>Preguntas al cliente</h2>
          <CharlaReto
            r={r}
            hilo={mia?.id ?? null}
            parte="proveedor"
            etiqueta="Tu pregunta"
            cerrado={r.estado !== 'abierto'}
            enviar={(texto) => hacer({ tipo: 'mensaje', candidaturaId: null, texto })}
            ocupado={ocupado}
          />
        </section>
      ) : null}
    </>
  );
}
