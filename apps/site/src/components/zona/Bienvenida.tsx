import { PerfilSchema, type DatosEmpresa, type InicioZona, type ListaLicitaciones } from '@landu/contracts';
import { licitacionesPara, pantallasBienvenida, type PantallaBienvenida, type PerfilProveedor } from '@landu/core';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Adjunto } from '@/lib/asistente';
import { ayudasPara } from '@/lib/ayudas';
import { siguenAbiertas } from '@/lib/licitaciones';
import { PROVINCIAS, SECTORES } from '@/lib/problemas';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { ASI_FUNCIONA, cuantos, EJEMPLOS_RETO, PERFIL } from '@/lib/zona-textos';
import { LanduLogo } from '../LanduLogo';
import { AnosYProvincia, leerPerfil, PERFIL_VACIO, type PerfilEscrito } from './CamposPerfil';
import { ContarReto } from './ContarReto';
import { encajan } from './Empresa';
import { conLoEscrito, Habilidades } from './Habilidades';
import { Opciones } from './Opciones';
import { Icono } from './Piezas';
import { Interruptor } from './Avisos';

const FALLO = 'No se ha podido guardar. Prueba otra vez en un momento.';

interface Props {
  api: ZonaApi;
  datos: InicioZona;
  licitaciones: ListaLicitaciones | null | 'fallo';
  contar: (texto: string, adjuntos: Adjunto[]) => void;
  /** Vuelve a pedir los datos. Dice si han llegado. */
  alCambiar: () => Promise<boolean>;
  /** La da por vista. Con una ruta, abre esa pantalla. */
  terminar: (ruta?: string) => void;
}
type PropsPantalla = Props & {
  seguir: () => void;
  /** Guarda y pasa a la siguiente. */
  guardar: (que: () => Promise<void>) => Promise<void>;
  ocupado: boolean;
};

/**
 * La primera vez que alguien entra. Pregunta solo lo que falta, una cosa por pantalla, y acaba en algo que ya puede
 * hacer. Se puede saltar en cualquier momento y volver a ver desde su cuenta.
 */
export function Bienvenida(props: Props) {
  const { datos, terminar, alCambiar } = props;
  // Se decide al empezar: al guardar deja de faltar, y las pantallas no pueden cambiar a mitad.
  const [pantallas] = useState(() => pantallasBienvenida(datos.yo));
  const [n, setN] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) primera.current = false;
    else {
      window.scrollTo(0, 0);
      titulo.current?.focus({ preventScroll: true });
    }
  }, [n]);
  const guardar = async (que: () => Promise<void>) => {
    setOcupado(true);
    setFallo('');
    try {
      await que();
      // Las pantallas siguientes parten de lo guardado.
      if (!(await alCambiar())) throw new Error();
      setN((x) => x + 1);
    } catch (e) {
      setFallo((e instanceof ErrorZona && e.message) || FALLO);
    } finally {
      setOcupado(false);
    }
  };
  const actual = pantallas[n]!;
  const Pantalla = PANTALLAS[actual];
  const nombre = datos.yo.persona.split(' ')[0]!;
  return (
    <div className="bienvenida">
      <header>
        <LanduLogo size="sm" />
        {pantallas.length > 1 ? (
          <div className="bienvenida-avance">
            <span aria-hidden="true">
              {pantallas.map((p, i) => (
                <i key={p} className={i < n ? 'hecho' : i === n ? 'ahora' : ''} />
              ))}
            </span>
            <span>
              Paso {n + 1} de {pantallas.length}
            </span>
          </div>
        ) : null}
        <button type="button" className="enlace" onClick={() => terminar()}>
          Ahora no
        </button>
      </header>
      <main>
        <div className="bienvenida-paso" key={actual}>
          <h1 ref={titulo} tabIndex={-1}>
            {n === 0 ? <span>Hola, {nombre}. </span> : null}
            {TITULO[actual]}
          </h1>
          <Pantalla {...props} seguir={() => setN(n + 1)} guardar={guardar} ocupado={ocupado} />
          {fallo ? (
            <p className="aviso mal" role="alert">
              {fallo}
            </p>
          ) : null}
        </div>
        <aside aria-label="Así funciona Landu">
          <h2>Así funciona</h2>
          <ol>
            {ASI_FUNCIONA[datos.yo.papel === 'equipo' ? 'equipo' : datos.yo.parte].map(([icono, que, como]) => (
              <li key={que}>
                <Icono de={icono} />
                <b>{que}</b>
                <span>{como}</span>
              </li>
            ))}
          </ol>
        </aside>
      </main>
    </div>
  );
}

const TITULO: Record<PantallaBienvenida, string> = {
  empresa: '¿Cómo es tu empresa?',
  reto: '¿Cuál es vuestro primer reto?',
  perfil: '¿Cómo trabajas?',
  habilidades: '¿Qué sabes hacer mejor que nadie?',
  oportunidades: 'Ya puedes empezar',
  ideas: '¿Qué mejorarías en tu trabajo?',
};
const PANTALLAS: Record<PantallaBienvenida, (p: PropsPantalla) => ReactNode> = {
  empresa: TuEmpresa,
  reto: PrimerReto,
  perfil: ComoTrabajas,
  habilidades: QueSabes,
  oportunidades: Oportunidades,
  ideas: PrimerReto,
};

function TuEmpresa({ api, datos, guardar, ocupado }: PropsPantalla) {
  const [d, setD] = useState<DatosEmpresa>(datos.yo.datos ?? { sector: '', provincia: '' });
  const [falta, setFalta] = useState('');
  const ayudas = ayudasPara(d.provincia, d.sector, new Date().toISOString().slice(0, 10)).filter(
    (a) => a.aviso !== 'cerrada',
  ).length;
  const listo = Boolean(d.sector && d.provincia);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!listo) return setFalta(d.sector ? 'Elige la provincia.' : 'Elige el sector.');
        setFalta('');
        void guardar(() => api.guardarDatos(d));
      }}
    >
      <Opciones
        titulo="Sector"
        opciones={SECTORES}
        valor={d.sector}
        cambiar={(sector) => setD({ ...d, sector: sector as DatosEmpresa['sector'] })}
      />
      <div className="campo">
        <label htmlFor="b-provincia">Provincia</label>
        <select id="b-provincia" value={d.provincia} onChange={(e) => setD({ ...d, provincia: e.target.value })}>
          <option value="">Elige una provincia</option>
          {PROVINCIAS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      <p className="premio" role="status">
        {listo ? (
          <>
            <Icono de="manos" />
            <span>
              <b>{cuantos(ayudas, 'ayuda pública', 'ayudas públicas')}</b> para vosotros. Las tendrás en «Ayudas».
            </span>
          </>
        ) : null}
      </p>
      <Seguir falta={falta} ocupado={ocupado} />
      <p className="nota-pie">Los proveedores no lo ven.</p>
    </form>
  );
}

function PrimerReto({ api, datos, contar, terminar }: PropsPantalla) {
  return (
    <>
      <ContarReto
        api={api}
        datos={datos}
        ejemplos={EJEMPLOS_RETO}
        contar={(texto, adjuntos) => {
          terminar();
          contar(texto, adjuntos);
        }}
      />
      <button type="button" className="enlace" onClick={() => terminar()}>
        Lo cuento luego
      </button>
    </>
  );
}

function ComoTrabajas({ api, guardar, ocupado }: PropsPantalla) {
  const [p, setP] = useState<PerfilEscrito>({ ...PERFIL_VACIO, tipo: '', ofrece: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const poner = (clave: keyof PerfilEscrito, valor: string) => {
    setP({ ...p, [clave]: valor });
    setErrores({ ...errores, [clave]: '' });
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const bien = PerfilSchema.safeParse(leerPerfil(p));
    if (bien.success) return void guardar(() => api.guardarPerfil(bien.data));
    setErrores({
      ...Object.fromEntries(bien.error.issues.map((x) => [String(x.path[0]), x.message])),
      ...(p.tipo ? {} : { tipo: 'Elige si eres una empresa o freelance.' }),
      ...(p.ofrece ? {} : { ofrece: 'Elige qué ofreces.' }),
    });
  };
  return (
    <form noValidate onSubmit={enviar}>
      {(['tipo', 'ofrece', 'trabajo'] as const).map((k) => (
        <div key={k}>
          <Opciones
            titulo={{ tipo: 'Eres', ofrece: 'Ofreces', trabajo: 'Trabajas' }[k]}
            opciones={PERFIL[k] as readonly (readonly [string, string])[]}
            valor={p[k]}
            cambiar={(v) => poner(k, v)}
          />
          {errores[k] ? (
            <p className="error" role="alert">
              {errores[k]}
            </p>
          ) : null}
        </div>
      ))}
      <div className="par">
        <AnosYProvincia id="b" p={p} cambiar={poner} errores={errores} />
      </div>
      <Seguir ocupado={ocupado} />
    </form>
  );
}

function QueSabes({ api, datos, licitaciones, guardar, seguir, ocupado }: PropsPantalla) {
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [texto, setTexto] = useState('');
  const sabe = conLoEscrito(elegidas, texto);
  const [error, setError] = useState('');
  const cuantas = paraEl(licitaciones, { habilidades: sabe });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const perfil = datos.yo.perfil;
        if (!sabe.length) return setError('Elige al menos una o pulsa «Saltar».');
        if (!perfil) return setError(FALLO);
        const bien = PerfilSchema.safeParse({ ...perfil, habilidades: sabe });
        if (!bien.success) return setError(bien.error.issues[0]!.message);
        setError('');
        void guardar(() => api.guardarPerfil(bien.data));
      }}
    >
      <Habilidades
        etiqueta="Elige todo lo que hagas bien"
        valor={elegidas}
        cambiar={(v) => {
          setElegidas(v);
          setError('');
        }}
        texto={texto}
        escribir={setTexto}
        error={error}
      />
      <p className="premio" role="status">
        {cuantas ? (
          <>
            <Icono de="columnas" />
            <span>
              <b>{cuantos(cuantas, 'licitación pública abierta', 'licitaciones públicas abiertas')}</b> para ti.
            </span>
          </>
        ) : null}
      </p>
      <div className="botones">
        <button type="submit" className="boton" disabled={ocupado}>
          Seguir
        </button>
        <button type="button" className="boton suave" disabled={ocupado} onClick={seguir}>
          Saltar
        </button>
      </div>
    </form>
  );
}

function Oportunidades({ api, datos, licitaciones, alCambiar, terminar }: PropsPantalla) {
  const { enRevision } = datos.yo;
  const retos = enRevision ? datos.retosEnEspera : encajan(datos);
  const publicas = paraEl(licitaciones, datos.yo.perfil);
  return (
    <>
      <div className="hallazgos">
        <button type="button" onClick={() => terminar('retos')}>
          <Icono de="brujula" />
          <b>{retos || 'Aún no hay'}</b>
          <span>
            {retos === 1 ? 'reto' : 'retos'} {enRevision ? 'en cuanto te revisemos' : 'para ti'}
          </span>
          <span className="ir">{enRevision ? 'Ver cómo va' : 'Ver los retos'}</span>
        </button>
        {licitaciones === 'fallo' ? null : (
          <button type="button" onClick={() => terminar('licitaciones')}>
            <Icono de="columnas" />
            <b>{licitaciones ? publicas || licitaciones.abiertas.length : '…'}</b>
            <span>{publicas ? 'licitaciones para ti' : 'licitaciones abiertas'}</span>
            <span className="ir">Ver las licitaciones</span>
          </button>
        )}
      </div>
      {datos.avisos?.retos === undefined ? null : (
        <Interruptor tipo="retos" inicial={datos.avisos.retos} api={api} alCambiar={() => void alCambiar()}>
          Avisarme por correo de cada reto nuevo
        </Interruptor>
      )}
      <button type="button" className="boton" onClick={() => terminar()}>
        Ir a mi zona
      </button>
    </>
  );
}

const paraEl = (l: Props['licitaciones'], perfil: Pick<PerfilProveedor, 'habilidades'> | null) =>
  l && l !== 'fallo' ? licitacionesPara(siguenAbiertas(l.abiertas, new Date()), perfil).length : 0;

const Seguir = ({ falta, ocupado }: { falta?: string; ocupado: boolean }) => (
  <>
    {falta ? (
      <p className="error" role="alert">
        {falta}
      </p>
    ) : null}
    <button type="submit" className="boton" disabled={ocupado}>
      Seguir
    </button>
  </>
);
