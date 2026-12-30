import { CASOS_MAX, PerfilSchema } from '@landu/contracts';
import { FUERA_DE_ESPANA, type Caso, type PerfilProveedor } from '@landu/core';
import { useState } from 'react';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { cuantos, PERFIL } from '@/lib/zona-textos';
import { Titular } from './Ayuda';
import { CamposPerfil, leerPerfil, PERFIL_VACIO } from './CamposPerfil';
import { Ir } from './contexto';
import { Icono, type NombreIcono } from './Piezas';

/** Lo que el proveedor cuenta de sí mismo para que le lleguen los retos que le encajan. */
export function MiPerfil({
  perfil,
  api,
  alGuardar,
  retos,
}: {
  perfil: PerfilProveedor | null;
  api: ZonaApi;
  alGuardar: () => Promise<void>;
  /** Cuántos retos abiertos le encajan. */
  retos: number;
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
  if (!abierto && perfil) return <Ver perfil={perfil} retos={retos} cambiar={() => setAbierto(true)} />;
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
          await alGuardar();
          setAbierto(false);
        } catch (x) {
          setFallo((x instanceof ErrorZona && x.message) || 'No se ha podido guardar. Prueba otra vez en un momento.');
        } finally {
          setOcupado(false);
        }
      }}
    >
      <Titular
        nivel={2}
        ayuda="Cada cliente elige a qué proveedores les llega su reto. Con esto sabemos cuáles encajan contigo."
      >
        {perfil ? 'Tu perfil' : 'Completa tu perfil para ver más retos'}
      </Titular>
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
        <p>Sin nombres de clientes. Los ve quien busca a una persona, si te presentas.</p>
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

const FICHA = [
  ['tipo', 'Quién eres', 'persona'],
  ['ofrece', 'Qué ofreces', 'carpeta'],
  ['trabajo', 'Cómo trabajas', 'manos'],
] as const satisfies [keyof typeof PERFIL, string, NombreIcono][];

function Ver({ perfil: p, retos, cambiar }: { perfil: PerfilProveedor; retos: number; cambiar: () => void }) {
  const ficha: [string, string, NombreIcono][] = [
    ...FICHA.map(([k, nombre, icono]): [string, string, NombreIcono] => [
      nombre,
      PERFIL[k].find(([v]) => v === p[k])![1],
      icono,
    ]),
    ['Dónde estás', p.provincia === FUERA_DE_ESPANA ? 'Fuera de España' : p.provincia, 'brujula'],
    ['Experiencia', cuantos(p.anos, 'año', 'años'), 'reloj'],
  ];
  return (
    <section aria-label="Tu perfil" className="caso">
      <div className="fila">
        <Titular nivel={2} ayuda="Decide qué retos te llegan. La provincia solo se puede cambiar una vez al mes.">
          Lo que cuentas de ti
        </Titular>
        <button type="button" className="enlace" onClick={cambiar}>
          Cambiar
        </button>
      </div>
      <dl className="datos-empresa">
        {ficha.map(([nombre, valor, icono]) => (
          <div key={nombre}>
            <Icono de={icono} />
            <dt>{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <h3>Qué sabes hacer</h3>
      {p.habilidades.length ? (
        <ul className="fichas">
          {p.habilidades.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ) : (
        <button type="button" className="enlace" onClick={cambiar}>
          Añadir lo que sabes hacer
        </button>
      )}
      <h3>Casos resueltos</h3>
      {p.casos.length ? (
        <ul className="casos-resueltos">
          {p.casos.map((c, i) => (
            <li key={i}>
              <b>{c.problema}</b>
              <p>{c.solucion}</p>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className="enlace" onClick={cambiar}>
          Añadir un caso: es lo primero que mira un cliente
        </button>
      )}
      <Ir a="retos" className="llevar">
        <Icono de="brujula" />
        {cuantos(retos, 'reto abierto', 'retos abiertos')} para ti
      </Ir>
    </section>
  );
}
