import type { AltaReto, EmpresaPanel, PeticionRetoLandu, PlataformaPanel, RetoEntranteResumen } from '@landu/contracts';
import {
  pistas,
  seIdentifica,
  type Candidatura,
  type Evaluacion,
  type FichaReto,
  type Pista,
  type RetoZona,
} from '@landu/core';
import { useState } from 'react';
import { PRESUPUESTOS, SECTORES } from '@/lib/problemas';
import { cuantos, fecha, fechaHora, QUE_RETO } from '@/lib/zona-textos';
import { zonaAmplia } from '@/lib/zonas';
import { CharlaReto } from './CharlaReto';
import { EnviarTexto } from './EnviarTexto';
import { Marca, Vacio } from './Piezas';
import { VerPropuesta } from './VerPropuesta';

type HacerPanel = (a: PeticionRetoLandu) => Promise<boolean>;
const nombreDe = (lista: readonly (readonly [string, string])[], v: string) => lista.find(([x]) => x === v)?.[1] ?? '';
const ESTADO = {
  borrador: 'Pendiente de que lo publique el cliente',
  abierto: 'Abierto',
  elegido: 'Elegido',
  cerrado: 'Cerrado',
} as const;

const VACIA: FichaReto = { titulo: '', descripcion: '', alcance: '', sector: '', zona: '', presupuesto: '' };
const CAMPOS: [keyof FichaReto, string, number, number][] = [
  ['titulo', 'Título', 1, 160],
  ['descripcion', 'Qué se quiere resolver', 5, 4000],
  ['alcance', 'Lo que conviene saber: herramientas, volúmenes, límites', 4, 4000],
  ['sector', 'Sector', 1, 80],
  ['zona', 'Zona amplia, sin municipio ni provincia', 1, 80],
  ['presupuesto', 'Presupuesto', 1, 80],
];
function CamposFicha({ id, ficha, cambiar }: { id: string; ficha: FichaReto; cambiar: (f: FichaReto) => void }) {
  return CAMPOS.map(([k, etiqueta, filas, maximo]) => {
    const props = {
      id: `${id}${k}`,
      maxLength: maximo,
      required: k === 'titulo' || k === 'descripcion',
      value: ficha[k],
      onChange: (e: { target: { value: string } }) => cambiar({ ...ficha, [k]: e.target.value }),
    };
    return (
      <div className="campo" key={k}>
        <label htmlFor={props.id}>{etiqueta}</label>
        {filas > 1 ? <textarea rows={filas} {...props} /> : <input {...props} />}
      </div>
    );
  });
}
const ParaTodos = ({ si, cambiar }: { si: boolean; cambiar: (v: boolean) => void }) => (
  <label className="acepto">
    <input type="checkbox" checked={si} onChange={(e) => cambiar(e.target.checked)} />
    <span>Lo ven todos los proveedores dados de alta. Si no, solo los que invites.</span>
  </label>
);

export function PanelRetos({
  datos,
  ocupado,
  crear,
  actuar,
}: {
  datos: PlataformaPanel;
  ocupado: boolean;
  crear: (a: AltaReto) => Promise<boolean>;
  actuar: (id: string, a: PeticionRetoLandu) => Promise<boolean>;
}) {
  // `null`: cerrado. `{ de: null }`: un reto que no viene de la web.
  const [abre, setAbre] = useState<{ de: RetoEntranteResumen | null } | null>(null);
  const [anteriores, vivos] = [true, false].map((fin) =>
    datos.retos.filter((r) => (r.estado === 'elegido' || r.estado === 'cerrado') === fin),
  ) as [RetoZona[], RetoZona[]];
  return (
    <section aria-label="Retos">
      <h2>Retos</h2>
      {datos.entrantes.length ? (
        <ul className="lista tabla" aria-label="Llegados de la web">
          {datos.entrantes.map((e) => (
            <li key={e.id} className="fila">
              <span>
                <b>{e.empresa}</b>
                <span className="recorta">{e.titulo || e.descripcion}</span>
              </span>
              <button type="button" className="enlace" onClick={() => setAbre({ de: e })}>
                Preparar la ficha<span className="solo-lector"> de {e.empresa}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {abre ? (
        <AbrirReto
          key={abre.de?.id ?? ''}
          de={abre.de}
          hayCorreo={datos.hayCorreo}
          clientes={datos.empresas.filter((e) => e.parte === 'cliente')}
          ocupado={ocupado}
          cerrar={() => setAbre(null)}
          crear={crear}
        />
      ) : (
        <button type="button" className="boton suave" onClick={() => setAbre({ de: null })}>
          Abrir un reto que no viene de la web
        </button>
      )}
      {vivos.map((r) => (
        <UnReto
          key={r.id}
          r={r}
          pendiente={datos.tareasRetos.filter((t) => t.retoId === r.id).map((t) => QUE_RETO[t.que])}
          proveedores={datos.empresas.filter((e) => e.parte === 'proveedor')}
          ocupado={ocupado}
          hacer={(a) => actuar(r.id, a)}
        />
      ))}
      {vivos.length ? null : <Vacio>No hay ningún reto en marcha.</Vacio>}
      {anteriores.length ? (
        <details className="caso">
          <summary>
            <b>Anteriores ({anteriores.length})</b>
          </summary>
          <ul className="lista tabla">
            {anteriores.map((r) => (
              <li key={r.id} className="fila">
                <span>
                  <b>{r.titulo}</b>
                  <span>
                    {r.cliente.nombre}
                    {r.motivoCierre ? `. ${r.motivoCierre}` : ''}
                  </span>
                </span>
                <span>{r.candidaturas.find((c) => c.id === r.elegidaId)?.proveedor.nombre ?? ESTADO[r.estado]}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

const enDosSemanas = () => new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

function AbrirReto({
  de,
  hayCorreo,
  clientes,
  crear,
  cerrar,
  ocupado,
}: {
  de: RetoEntranteResumen | null;
  hayCorreo: boolean;
  clientes: EmpresaPanel[];
  crear: (a: AltaReto) => Promise<boolean>;
  cerrar: () => void;
  ocupado: boolean;
}) {
  const [ficha, setFicha] = useState<FichaReto>(
    de
      ? {
          ...VACIA,
          titulo: de.titulo,
          descripcion: de.descripcion,
          alcance: de.alcance,
          sector: nombreDe(SECTORES, de.sector),
          zona: zonaAmplia(de.provincia),
          presupuesto: nombreDe(PRESUPUESTOS, de.presupuesto),
        }
      : VACIA,
  );
  const [paraTodos, setParaTodos] = useState(true);
  const [clienteId, setClienteId] = useState(de?.clienteId ?? '');
  const [clienteNuevo, setClienteNuevo] = useState(de?.empresa ?? '');
  const [proponerAntes, setProponerAntes] = useState(enDosSemanas);
  return (
    <form
      className="caso"
      aria-label="Ficha del reto"
      onSubmit={async (e) => {
        e.preventDefault();
        const alta = { ficha, paraTodos, proponerAntes, entranteId: de?.id ?? null, clienteId: clienteId || null };
        if (await crear({ ...alta, clienteNuevo: clienteId ? '' : clienteNuevo })) cerrar();
      }}
    >
      <h3>{de ? `Ficha para el reto de ${de.empresa}` : 'Ficha de un reto nuevo'}</h3>
      <p className="nota-pie">
        Los proveedores solo ven esta ficha. Quita lo que permita adivinar la empresa: marcas propias, municipio o
        cifras muy conocidas. El cliente la revisa y la publica.
      </p>
      <div className="par">
        <div className="campo">
          <label htmlFor="r-cliente">Cliente</label>
          <select id="r-cliente" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
            <option value="">Dar de alta uno nuevo</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        {clienteId ? null : (
          <div className="campo">
            <label htmlFor="r-nuevo">Nombre de la empresa</label>
            <input
              id="r-nuevo"
              required
              minLength={2}
              maxLength={160}
              value={clienteNuevo}
              onChange={(e) => setClienteNuevo(e.target.value)}
            />
          </div>
        )}
        <div className="campo">
          <label htmlFor="r-plazo">Propuestas hasta</label>
          <input
            id="r-plazo"
            type="date"
            required
            value={proponerAntes}
            onChange={(e) => setProponerAntes(e.target.value)}
          />
        </div>
      </div>
      <CamposFicha id="r-" ficha={ficha} cambiar={setFicha} />
      <ParaTodos si={paraTodos} cambiar={setParaTodos} />
      {clienteId ? null : (
        <p className="nota-pie">
          {de && hayCorreo
            ? `${de.nombre} (${de.email}) recibirá un enlace para entrar y revisarla. Si ya entra como proveedor, dale acceso con otro correo en Empresas.`
            : `Para que pueda publicarla, ${de ? `da acceso a ${de.nombre} (${de.email})` : 'da acceso a alguien de la empresa'} después, en Empresas.`}
        </p>
      )}
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          Enviar al cliente para que la publique
        </button>
        <button type="button" className="boton suave" onClick={cerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function UnReto({
  r,
  pendiente,
  proveedores,
  hacer,
  ocupado,
}: {
  r: RetoZona;
  pendiente: string[];
  proveedores: EmpresaPanel[];
  hacer: HacerPanel;
  ocupado: boolean;
}) {
  // Solo al entrar: no se cierra solo al resolver lo último que quedaba.
  const [abierto] = useState(pendiente.length > 0);
  const [cerrando, setCerrando] = useState(false);
  const [plazo, setPlazo] = useState(r.proponerAntes);
  const [invita, setInvita] = useState('');
  const libres = proveedores.filter((p) => !r.candidaturas.some((c) => c.invitada && c.proveedor.id === p.id));
  return (
    <details className="caso" open={abierto}>
      <summary>
        <span className="fila">
          <b className="titulo">{r.titulo}</b>
          <Marca tono={pendiente.length ? 'ojo' : 'neutro'}>{pendiente.join('. ') || ESTADO[r.estado]}</Marca>
        </span>
        <span>
          {r.cliente.nombre}. Propuestas hasta el {fecha(r.proponerAntes)}.{' '}
          {r.paraTodos ? 'Lo ven todos' : 'Solo con invitación'}.
        </span>
      </summary>
      {r.estado === 'borrador' ? <EditarFicha key={r.version} r={r} hacer={hacer} ocupado={ocupado} /> : null}
      {r.candidaturas.map((c) => (
        <UnaCandidatura key={c.id} c={c} r={r} hacer={hacer} ocupado={ocupado} />
      ))}
      <div className="par alta">
        <form
          className="acceso"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await hacer({ tipo: 'invitar', proveedorId: invita })) setInvita('');
          }}
        >
          <div className="campo">
            <label htmlFor={`i${r.id}`}>Invitar a un proveedor</label>
            <select id={`i${r.id}`} required value={invita} onChange={(e) => setInvita(e.target.value)}>
              <option value="">Elige uno</option>
              {libres.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="enlace" disabled={ocupado || !invita}>
            Invitar
          </button>
        </form>
        <form
          className="acceso"
          onSubmit={(e) => {
            e.preventDefault();
            void hacer({ tipo: 'plazo', proponerAntes: plazo });
          }}
        >
          <div className="campo">
            <label htmlFor={`p${r.id}`}>Propuestas hasta</label>
            <input id={`p${r.id}`} type="date" required value={plazo} onChange={(e) => setPlazo(e.target.value)} />
          </div>
          <button type="submit" className="enlace" disabled={ocupado || plazo === r.proponerAntes}>
            Cambiar el plazo
          </button>
        </form>
      </div>
      <h3>Con el cliente</h3>
      <CharlaReto
        r={r}
        hilo={null}
        parte="landu"
        etiqueta={`Mensaje para ${r.cliente.nombre}`}
        enviar={(texto) => hacer({ tipo: 'mensaje', texto })}
        ocupado={ocupado}
      />
      {cerrando ? (
        <EnviarTexto
          etiqueta="Por qué se cierra (lo lee el cliente)"
          boton="Cerrar el reto"
          suave
          maximo={1000}
          ocupado={ocupado}
          enviar={(motivo) => hacer({ tipo: 'cerrar', motivo })}
        />
      ) : (
        <button type="button" className="enlace" onClick={() => setCerrando(true)}>
          Cerrar este reto
        </button>
      )}
    </details>
  );
}

function EditarFicha({ r, hacer, ocupado }: { r: RetoZona; hacer: HacerPanel; ocupado: boolean }) {
  const [ficha, setFicha] = useState<FichaReto>(
    () => Object.fromEntries(CAMPOS.map(([k]) => [k, r[k]])) as unknown as FichaReto,
  );
  const [paraTodos, setParaTodos] = useState(r.paraTodos);
  return (
    <details>
      <summary>Cambiar la ficha antes de que se publique</summary>
      <form
        className="enviar-texto"
        onSubmit={(e) => {
          e.preventDefault();
          void hacer({ tipo: 'editar', version: r.version, ficha, paraTodos });
        }}
      >
        <CamposFicha id={r.id} ficha={ficha} cambiar={setFicha} />
        <ParaTodos si={paraTodos} cambiar={setParaTodos} />
        <button type="submit" className="boton suave" disabled={ocupado}>
          Guardar la ficha
        </button>
      </form>
    </details>
  );
}

const RESULTADO: Record<Evaluacion, string> = {
  presentada: 'Presentada al cliente',
  devuelta: 'Devuelta para corregir',
  descartada: 'Descartada',
};

const PISTA: Record<Pista, string> = {
  nombre: 'su nombre',
  correo: 'un correo',
  telefono: 'un teléfono',
  web: 'una web',
};
/** No impide nada: solo avisa a Landu de lo que verá el cliente si lo pasa. */
function SeIdentifica({ halladas }: { halladas: Pista[] }) {
  if (!halladas.length) return null;
  const lista = new Intl.ListFormat('es').format(halladas.map((p) => PISTA[p]));
  return <p className="consejo">Lleva {lista}. Si lo pasas, el cliente sabrá qué proveedor es antes de elegir.</p>;
}

function UnaCandidatura({
  c,
  r,
  hacer,
  ocupado,
}: {
  c: Candidatura;
  r: RetoZona;
  hacer: HacerPanel;
  ocupado: boolean;
}) {
  const p = c.propuestas.at(-1);
  const porEvaluar = p && !p.evaluacion && !c.rechazo;
  const mensajes = r.mensajes.filter((m) => m.candidaturaId === c.id);
  const estado = c.rechazo
    ? `Dijo que no: ${c.rechazo.motivo}`
    : p
      ? p.evaluacion
        ? RESULTADO[p.evaluacion.resultado]
        : 'Por evaluar'
      : c.invitada
        ? 'Invitado, sin propuesta'
        : 'Ha preguntado, sin propuesta';
  return (
    <article className="salida" aria-label={c.proveedor.nombre}>
      <span className="fila">
        <b>{c.proveedor.nombre}</b>
        <span>{estado}</span>
      </span>
      {p ? (
        <details open={porEvaluar}>
          <summary>
            Propuesta enviada el {fecha(p.at)}
            {p.vuelta > 1 ? `, ${cuantos(p.vuelta, 'versión', 'versiones')}` : ''}
          </summary>
          <VerPropuesta p={p} />
        </details>
      ) : null}
      {porEvaluar ? <SeIdentifica halladas={seIdentifica(p, c.proveedor.nombre)} /> : null}
      {porEvaluar ? (
        <Evaluar
          ocupado={ocupado}
          evaluar={(resultado, motivo) =>
            hacer({ tipo: 'evaluar', candidaturaId: c.id, vuelta: p.vuelta, resultado, motivo })
          }
        />
      ) : null}
      {mensajes.length ? (
        <ol className="charla" aria-label={`Mensajes con ${c.proveedor.nombre}`}>
          {mensajes.map((m) => (
            <li key={m.id}>
              <span>
                {m.persona}, {m.de}. {fechaHora(m.at)}
                {m.paso === 'retenido' ? '. No se pasó' : ''}
              </span>
              <p>{m.texto}</p>
              {m.paso === 'pendiente' && m.de === 'proveedor' ? (
                <SeIdentifica halladas={pistas(m.texto, [c.proveedor.nombre])} />
              ) : null}
              {m.paso === 'pendiente' ? (
                <div className="botones">
                  {([true, false] as const).map((pasa) => (
                    <button
                      key={String(pasa)}
                      type="button"
                      className="enlace"
                      disabled={ocupado}
                      onClick={() => void hacer({ tipo: 'pasar', mensajeId: m.id, pasa })}
                    >
                      {pasa ? 'Pasárselo' : 'No pasarlo'}
                    </button>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
    </article>
  );
}

function Evaluar({
  evaluar,
  ocupado,
}: {
  evaluar: (r: Evaluacion, motivo: string) => Promise<boolean>;
  ocupado: boolean;
}) {
  const [resultado, setResultado] = useState<'devuelta' | 'descartada' | null>(null);
  if (resultado)
    return (
      <>
        <EnviarTexto
          etiqueta={
            resultado === 'devuelta' ? 'Qué tiene que cambiar (lo lee el proveedor)' : 'Por qué (lo lee el proveedor)'
          }
          boton={resultado === 'devuelta' ? 'Pedir cambios' : 'Descartar la propuesta'}
          ocupado={ocupado}
          enviar={(motivo) => evaluar(resultado, motivo)}
        />
        <button type="button" className="enlace" onClick={() => setResultado(null)}>
          Volver
        </button>
      </>
    );
  return (
    <div className="botones">
      <button type="button" className="boton" disabled={ocupado} onClick={() => void evaluar('presentada', '')}>
        Presentar al cliente
      </button>
      <button type="button" className="boton suave" onClick={() => setResultado('devuelta')}>
        Pedir cambios
      </button>
      <button type="button" className="boton suave" onClick={() => setResultado('descartada')}>
        Descartar
      </button>
    </div>
  );
}
