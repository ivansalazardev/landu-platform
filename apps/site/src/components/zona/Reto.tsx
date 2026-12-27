import type { RetoAbierto } from '@landu/contracts';
import type { AccionReto, FichaReto, Parte, RetoZona } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { fecha, SITUACION } from '@/lib/zona-textos';
import { resumirReto } from '@landu/core';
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
  const props = { z, hacer, ocupado, error };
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

export function Ficha({ r }: { r: FichaReto }) {
  return (
    <section aria-label="La ficha" className="ficha-reto">
      <dl>
        {(
          [
            ['Sector', r.sector],
            ['Zona', r.zona],
            ['Presupuesto', r.presupuesto],
          ] as const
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
    </section>
  );
}

interface Props {
  z: RetoAbierto;
  hacer: HacerReto;
  ocupado: boolean;
  error: React.ReactNode;
}

function DelCliente({ z, hacer, ocupado, error }: Props) {
  const { reto: r } = z;
  if (r.estado === 'borrador')
    return (
      <>
        <p className="entradilla">
          Esto es lo único que verán los proveedores. No dice de qué empresa es. Si algo no está bien, escríbenos abajo
          antes de publicarlo.
        </p>
        <Ficha r={r} />
        {error}
        <div className="botones">
          <button
            type="button"
            className="boton"
            disabled={ocupado}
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
        <Ficha r={r} />
      </details>
      <ConLandu r={r} hacer={hacer} ocupado={ocupado} />
      {r.estado === 'abierto' ? <Cerrar hacer={hacer} ocupado={ocupado} /> : null}
    </>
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
      <Ficha r={r} />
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
