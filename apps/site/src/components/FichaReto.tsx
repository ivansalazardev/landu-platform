'use client';

import { RevisionRetoSchema, type AyudaHoja, type RetoPanel, type RevisionReto } from '@landu/contracts';
import { leerNumero } from '@landu/core';
import { useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { ayudasPara } from '@/lib/ayudas';
import type { PanelApi } from '@/lib/panel-api';
import { FECHAS, PLANTILLAS, PRESUPUESTOS, PROBLEMAS, SECTORES } from '@/lib/problemas';
import { cifrasComoTexto, revisionInicial } from '@/lib/revision';
import { RUTAS } from '@/lib/rutas';
import { HojaRevisada } from './HojaRevisada';

export interface FichaHandle {
  /** `false` si había cambios y no se han podido guardar. */
  guardarSiHaceFalta(): Promise<boolean>;
}

const lineas = (t: string) =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
const enTexto = (opciones: readonly (readonly [string, string])[], v: string) =>
  opciones.find(([c]) => c === v)?.[1] ?? 'Sin contestar';
const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function FichaReto({
  ref,
  fila,
  api,
  sesion,
  cambiar,
  fallo,
}: {
  ref: Ref<FichaHandle>;
  fila: RetoPanel;
  api: PanelApi;
  sesion: string;
  cambiar: (r: RetoPanel) => void;
  fallo: (e: unknown) => void;
}) {
  const { reto } = fila;
  const problema = PROBLEMAS[reto.problema];
  const inicial = useMemo(() => revisionInicial(fila), [fila]);
  const [rev, setRev] = useState<RevisionReto>(inicial);
  const [cifras, setCifras] = useState(() => cifrasComoTexto(reto.problema, inicial.cifras));
  const [soluciones, setSoluciones] = useState(inicial.soluciones.join('\n'));
  const [preguntas, setPreguntas] = useState(inicial.preguntas.join('\n'));
  const [cambios, setCambios] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [estado, setEstado] = useState('');
  const [error, setError] = useState('');

  const actual: RevisionReto = useMemo(() => {
    const leidas: Record<string, number> = {};
    for (const [k, v] of Object.entries(cifras)) {
      const n = leerNumero(v);
      if (n !== null) leidas[k] = n;
    }
    return { ...rev, cifras: leidas, soluciones: lineas(soluciones), preguntas: lineas(preguntas) };
  }, [rev, cifras, soluciones, preguntas]);

  const ediciones = useRef(0);
  const tocar = () => {
    ediciones.current += 1;
    setCambios(true);
    setEstado('');
    setError('');
  };
  const poner = (parte: Partial<RevisionReto>) => {
    setRev((r) => ({ ...r, ...parte }));
    tocar();
  };
  const ponerAyuda = (i: number, parte: Partial<AyudaHoja>) =>
    poner({ ayudas: rev.ayudas.map((a, j) => (j === i ? { ...a, ...parte } : a)) });

  function validar(): RevisionReto | null {
    const mala = problema.campos.find((c) => cifras[c.clave]?.trim() && leerNumero(cifras[c.clave]!) === null);
    if (mala) {
      setError(`«${mala.etiqueta}» no es un número.`);
      return null;
    }
    const r = RevisionRetoSchema.safeParse(actual);
    if (r.success) return r.data;
    const i = r.error.issues[0]!;
    setError(
      i.path[0] === 'ayudas' && i.path[2] === 'enlace'
        ? 'El enlace de la ayuda tiene que empezar por https://.'
        : i.path[0] === 'soluciones' || i.path[0] === 'preguntas'
          ? 'Hay demasiadas líneas o alguna es demasiado larga.'
          : i.message,
    );
    return null;
  }

  async function mandar(accion: (r: RevisionReto) => Promise<RetoPanel>, hecho: string): Promise<boolean> {
    const r = validar();
    if (!r) return false;
    setOcupado(true);
    const guardadas = ediciones.current;
    try {
      cambiar(await accion(r));
      // Si se ha seguido escribiendo mientras se guardaba, quedan cambios.
      if (ediciones.current === guardadas) setCambios(false);
      setEstado(hecho);
      return true;
    } catch (e) {
      fallo(e);
      return false;
    } finally {
      setOcupado(false);
    }
  }
  const guardar = () => mandar((r) => api.revisar(sesion, fila.id, r), 'Guardado.');

  useImperativeHandle(ref, () => ({
    guardarSiHaceFalta: async () => !cambios || (await guardar()),
  }));

  async function archivar() {
    if (cambios && !(await guardar())) return;
    setOcupado(true);
    try {
      cambiar(await api.archivar(sesion, fila.id, !fila.archivado));
    } catch (e) {
      fallo(e);
    } finally {
      setOcupado(false);
    }
  }

  const enlace = fila.hojaToken
    ? `${typeof location === 'undefined' ? '' : location.origin}${RUTAS.hoja}${fila.hojaToken}`
    : '';
  const mensaje = `Hola, ${reto.nombre}:

Aquí tienes la hoja con el reto que nos contaste, lo que cuesta, qué solución suele encajar y qué preguntar a un proveedor:

${enlace}

¿Te parece que refleja bien el reto? Si queréis resolverlo, os buscamos dos o tres opciones comparables.

Un saludo.`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setEstado('Mensaje copiado.');
    } catch {
      setEstado('No se ha podido copiar. Selecciona el texto y cópialo a mano.');
    }
  }

  const sugeridas = ayudasPara(reto.provincia, reto.sector, hoy()).filter(
    (a) => !rev.ayudas.some((x) => x.nombre === a.nombre),
  );

  return (
    <main className="ficha">
      <div className="ficha-edicion">
        <h2>{reto.empresa}</h2>
        <p className="contacto">
          {reto.nombre}, {reto.email ? <a href={`mailto:${reto.email}`}>{reto.email}</a> : 'sin correo'}
          {reto.telefono ? `, ${reto.telefono}` : ''}
        </p>
        <dl className="datos">
          <div>
            <dt>Provincia</dt>
            <dd>{reto.provincia || 'Sin contestar'}</dd>
          </div>
          <div>
            <dt>Sector</dt>
            <dd>{enTexto(SECTORES, reto.sector)}</dd>
          </div>
          <div>
            <dt>Tamaño</dt>
            <dd>{enTexto(PLANTILLAS, reto.plantilla)}</dd>
          </div>
          <div>
            <dt>Qué han probado</dt>
            <dd>{reto.intentos || 'Sin contestar'}</dd>
          </div>
        </dl>
        {reto.yaComprometido === 'si' ? (
          <p className="aviso">
            Ya han firmado o empezado algo. Antes de proponer una ayuda, comprueba si eso la deja fuera.
          </p>
        ) : null}

        <fieldset>
          <legend>El reto</legend>
          <div className="campo">
            <label htmlFor="p-descripcion">Descripción</label>
            <textarea
              id="p-descripcion"
              rows={4}
              value={rev.descripcion}
              onChange={(e) => poner({ descripcion: e.target.value })}
            />
          </div>
          <div className="cifras">
            {problema.campos.map((c) => (
              <div className="campo" key={c.clave}>
                <label htmlFor={`p-${c.clave}`}>{c.etiqueta}</label>
                <div className="con-unidad">
                  <input
                    id={`p-${c.clave}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={cifras[c.clave]}
                    onChange={(e) => {
                      const v = e.target.value;
                      setCifras((x) => ({ ...x, [c.clave]: v }));
                      tocar();
                    }}
                  />
                  <span aria-hidden="true">{c.unidad}</span>
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Para poder pedir ofertas</legend>
          <div className="dos">
            <div className="campo">
              <label htmlFor="p-decide">Quién decide</label>
              <input
                id="p-decide"
                maxLength={120}
                value={rev.quienDecide}
                onChange={(e) => poner({ quienDecide: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="p-presupuesto">Presupuesto posible</label>
              <select
                id="p-presupuesto"
                value={rev.presupuesto}
                onChange={(e) => poner({ presupuesto: e.target.value as RevisionReto['presupuesto'] })}
              >
                <option value="">Sin contestar</option>
                {PRESUPUESTOS.map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="p-fecha">Cuándo pueden decidir</label>
              <select
                id="p-fecha"
                value={rev.fechaDecision}
                onChange={(e) => poner({ fechaDecision: e.target.value as RevisionReto['fechaDecision'] })}
              >
                <option value="">Sin contestar</option>
                {FECHAS.map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Lo que les decimos</legend>
          <div className="campo">
            <label htmlFor="p-comentario">Comentario para esta empresa</label>
            <textarea
              id="p-comentario"
              rows={3}
              placeholder="Lo que has entendido en la conversación y por dónde empezarías."
              value={rev.comentario}
              onChange={(e) => poner({ comentario: e.target.value })}
            />
          </div>
          <div className="campo">
            <label htmlFor="p-soluciones">Soluciones que suelen encajar, una por línea</label>
            <textarea
              id="p-soluciones"
              rows={5}
              value={soluciones}
              onChange={(e) => {
                setSoluciones(e.target.value);
                tocar();
              }}
            />
          </div>
          <div className="campo">
            <label htmlFor="p-preguntas">Preguntas para un proveedor, una por línea</label>
            <textarea
              id="p-preguntas"
              rows={6}
              value={preguntas}
              onChange={(e) => {
                setPreguntas(e.target.value);
                tocar();
              }}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Ayudas que podrían encajar</legend>
          <p className="pista">
            Se sugieren por provincia, y por sector si es solo para industria, sin mirar tamaño. Confirma cada una en su
            web oficial antes de entregarla.
          </p>
          {rev.ayudas.map((a, i) => (
            <div className="ayuda" key={i}>
              <div className="campo">
                <label htmlFor={`p-ayuda-${i}`}>Ayuda</label>
                <input
                  id={`p-ayuda-${i}`}
                  value={a.nombre}
                  onChange={(e) => ponerAyuda(i, { nombre: e.target.value })}
                />
              </div>
              <div className="campo">
                <label htmlFor={`p-ayuda-nota-${i}`}>Qué ofrece y qué falta por comprobar</label>
                <textarea
                  id={`p-ayuda-nota-${i}`}
                  rows={3}
                  maxLength={600}
                  value={a.nota}
                  onChange={(e) => ponerAyuda(i, { nota: e.target.value })}
                />
              </div>
              <div className="dos">
                <div className="campo">
                  <label htmlFor={`p-ayuda-enlace-${i}`}>Enlace</label>
                  <input
                    id={`p-ayuda-enlace-${i}`}
                    type="url"
                    value={a.enlace}
                    onChange={(e) => ponerAyuda(i, { enlace: e.target.value.trim() })}
                  />
                </div>
                <div className="campo">
                  <label htmlFor={`p-ayuda-fecha-${i}`}>Comprobada el</label>
                  <input
                    id={`p-ayuda-fecha-${i}`}
                    type="date"
                    required
                    value={a.comprobada}
                    onChange={(e) => e.target.value && ponerAyuda(i, { comprobada: e.target.value })}
                  />
                </div>
              </div>
              <button
                type="button"
                className="enlace"
                onClick={() => poner({ ayudas: rev.ayudas.filter((_, j) => j !== i) })}
              >
                Quitar esta ayuda
              </button>
            </div>
          ))}
          {rev.ayudas.length < 10 ? (
            <div className="sugeridas">
              {sugeridas.map(({ confirmada, soloSector, aviso, ...a }) => (
                <button type="button" key={a.nombre} onClick={() => poner({ ayudas: [...rev.ayudas, a] })}>
                  Añadir {a.nombre}
                  {soloSector ? ` (solo ${soloSector})` : ''}
                  {aviso ? ' (no sirve ahora para un proyecto nuevo)' : ''}
                  {confirmada ? '' : ' (sin confirmar)'}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  poner({ ayudas: [...rev.ayudas, { nombre: '', nota: '', enlace: '', comprobada: hoy() }] })
                }
              >
                Añadir otra
              </button>
            </div>
          ) : null}
        </fieldset>

        <div className="ficha-acciones">
          <button
            type="button"
            className="boton"
            disabled={ocupado}
            onClick={() =>
              void mandar((r) => api.entregar(sesion, fila.id, r), 'Hoja lista. Envía el mensaje de abajo.')
            }
          >
            {fila.hojaToken ? 'Actualizar la hoja del cliente' : 'Preparar la hoja del cliente'}
          </button>
          <button type="button" className="boton suave" disabled={ocupado || !cambios} onClick={() => void guardar()}>
            Guardar
          </button>
          <button type="button" className="enlace" disabled={ocupado} onClick={() => void archivar()}>
            {fila.archivado ? 'Recuperar' : 'Archivar'}
          </button>
          <p role="status">
            {error ? <span className="error">{error}</span> : estado || (cambios ? 'Cambios sin guardar.' : '')}
          </p>
        </div>

        {fila.hojaToken ? (
          <div className="mensaje">
            <h3>Mensaje para {reto.nombre}</h3>
            <p>Landu no lo envía: cópialo y mándalo desde tu correo.</p>
            <textarea aria-label="Mensaje" readOnly rows={11} value={mensaje} />
            <button type="button" className="boton suave" onClick={() => void copiar()}>
              Copiar mensaje
            </button>
            <a href={enlace} target="_blank" rel="noreferrer">
              Abrir la hoja
            </a>
          </div>
        ) : null}
      </div>
      <div className="ficha-hoja">
        <p>Así la verá el cliente</p>
        <HojaRevisada empresa={reto.empresa} problema={reto.problema} revision={actual} />
      </div>
    </main>
  );
}
