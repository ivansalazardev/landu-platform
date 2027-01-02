'use client';

import { RetoEntranteSchema } from '@landu/contracts';
import { calcularCosteAnual, leerNumero, TIPOS_RETO, requisitosPendientes, type TipoReto } from '@landu/core';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { enviarReto, type ResultadoEnvio } from '@/lib/enviar-reto';
import { FECHAS, PLANTILLAS, PRESUPUESTOS, PROBLEMAS, PROVINCIAS, SECTORES } from '@/lib/problemas';
import { Cifra } from './Cifra';
import { IconoReto } from './IconoReto';
import { Hoja } from './Hoja';

const VACIO = {
  descripcion: '',
  intentos: '',
  quienDecide: '',
  presupuesto: '',
  fechaDecision: '',
  provincia: '',
  sector: '',
  plantilla: '',
  yaComprometido: '',
};
const CONTACTO_VACIO = { nombre: '', empresa: '', email: '', telefono: '' };
const BORRADOR = 'landu-reto-borrador';

type Reto = typeof VACIO;
type Contacto = typeof CONTACTO_VACIO;

function Campo({
  id,
  etiqueta,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      {error ? (
        <p className="error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Constructor({ infoDatos }: { infoDatos?: ReactNode }) {
  const [problema, setProblema] = useState<TipoReto>('tareas');
  const [valores, setValores] = useState<Record<string, string>>({});
  const [reto, setReto] = useState<Reto>(VACIO);
  const [contacto, setContacto] = useState<Contacto>(CONTACTO_VACIO);
  const [acepta, setAcepta] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [envio, setEnvio] = useState<'inicial' | 'enviando' | ResultadoEnvio>('inicial');
  const recuperado = useRef(false);
  const ultimoEnvio = useRef({ contenido: '', id: '' });

  // Guarda lo escrito en este navegador para no perderlo al recargar.
  // Los datos de contacto se quedan fuera a propósito.
  useEffect(() => {
    if (!recuperado.current) {
      recuperado.current = true;
      try {
        const b = JSON.parse(sessionStorage.getItem(BORRADOR) ?? 'null');
        if (b && TIPOS_RETO.includes(b.problema)) {
          setProblema(b.problema);
          setValores(b.valores ?? {});
          setReto({ ...VACIO, ...b.reto });
        }
      } catch {
        // Sin almacenamiento, el formulario funciona igual.
      }
      return;
    }
    try {
      sessionStorage.setItem(BORRADOR, JSON.stringify({ problema, valores, reto }));
    } catch {
      // Igual que arriba.
    }
  }, [problema, valores, reto]);

  const contenido = PROBLEMAS[problema];
  const { cifras, coste } = useMemo(() => {
    const leidas: Record<string, number> = {};
    for (const c of PROBLEMAS[problema].campos) {
      const n = leerNumero(valores[c.clave] ?? '');
      if (n !== null) leidas[c.clave] = n;
    }
    return { cifras: leidas, coste: calcularCosteAnual(problema, leidas) };
  }, [problema, valores]);
  const pendientes = requisitosPendientes({ ...reto, costeAnualEur: coste });

  const quitarError = (clave: string) =>
    setErrores((prev) => {
      const sig = { ...prev };
      delete sig[clave];
      return sig;
    });
  const cambiarReto = (clave: keyof Reto) => (e: { target: { value: string } }) => {
    setReto((prev) => ({ ...prev, [clave]: e.target.value }));
    quitarError(clave);
  };
  const cambiarContacto = (clave: keyof Contacto) => (e: { target: { value: string } }) => {
    setContacto((prev) => ({ ...prev, [clave]: e.target.value }));
    quitarError(clave);
  };
  const conError = (clave: string) => ({
    id: clave,
    'aria-invalid': errores[clave] ? true : undefined,
    'aria-describedby': errores[clave] ? `${clave}-error` : undefined,
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (envio === 'enviando') return;
    const mal: Record<string, string> = {};
    for (const c of contenido.campos) {
      if (valores[c.clave]?.trim() && cifras[c.clave] === undefined) {
        mal[c.clave] = 'Escribe solo un número, por ejemplo 2,5.';
      }
    }
    // El mismo contenido conserva su id, para que reintentar no duplique el reto.
    const contenidoEnvio = JSON.stringify([problema, valores, reto, contacto]);
    if (ultimoEnvio.current.contenido !== contenidoEnvio) {
      ultimoEnvio.current = { contenido: contenidoEnvio, id: crypto.randomUUID() };
    }
    const datos = RetoEntranteSchema.safeParse({
      envioId: ultimoEnvio.current.id,
      ...reto,
      ...contacto,
      problema,
      cifras,
      costeAnualEur: coste,
      aceptaContacto: acepta,
    });
    if (!datos.success) {
      for (const { path, message } of datos.error.issues) {
        mal[String(path[0] === 'cifras' ? path[1] : path[0])] ??= message;
      }
    }
    setErrores(mal);
    if (!datos.success || Object.keys(mal).length > 0) {
      setEnvio('inicial');
      const form = e.currentTarget as HTMLFormElement;
      const primero = [...form.elements].find((el) => el.id in mal);
      (primero as HTMLElement | undefined)?.focus();
      return;
    }
    setEnvio('enviando');
    const resultado = await enviarReto(datos.data);
    if (resultado === 'enviado') {
      try {
        sessionStorage.removeItem(BORRADOR);
      } catch {
        // Nada que limpiar.
      }
    }
    setEnvio(resultado);
  }

  return (
    <div className="constructor">
      {envio === 'enviado' ? (
        <div className="aviso bien" role="status">
          <h3>Lo tenemos, {contacto.nombre}</h3>
          <p>
            Te escribimos a {contacto.email} con la hoja revisada en 3 días laborables. Nadie más verá tus datos sin que
            tú lo autorices.
          </p>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate>
          <fieldset>
            <legend>¿Qué reto tenéis?</legend>
            <div className="puertas">
              {TIPOS_RETO.map((clave) => (
                <label key={clave} className="puerta">
                  <input
                    type="radio"
                    name="problema"
                    value={clave}
                    checked={problema === clave}
                    onChange={() => setProblema(clave)}
                  />
                  <span>
                    <IconoReto tipo={clave} />
                    <b>{PROBLEMAS[clave].nombre}</b>
                    {PROBLEMAS[clave].pregunta}
                  </span>
                </label>
              ))}
            </div>
            <Campo id="descripcion" etiqueta="Cuéntalo en dos frases" error={errores.descripcion}>
              <textarea
                {...conError('descripcion')}
                rows={3}
                placeholder={contenido.ayudaDescripcion}
                value={reto.descripcion}
                onChange={cambiarReto('descripcion')}
              />
            </Campo>
          </fieldset>

          <fieldset>
            <legend>¿Cuánto os cuesta?</legend>
            <p className="pista">A ojo vale. Si no sabes alguna cifra, déjala en blanco y la vemos juntos.</p>
            <div className="cifras">
              {contenido.campos.map((c) => (
                <Campo key={c.clave} id={c.clave} etiqueta={c.etiqueta} error={errores[c.clave]}>
                  <div className="con-unidad">
                    <input
                      {...conError(c.clave)}
                      inputMode="decimal"
                      autoComplete="off"
                      value={valores[c.clave] ?? ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        setValores((prev) => ({ ...prev, [c.clave]: v }));
                        quitarError(c.clave);
                      }}
                    />
                    <span aria-hidden="true">{c.unidad}</span>
                  </div>
                </Campo>
              ))}
            </div>
            {coste !== null ? (
              <p className="coste-movil">
                Os cuesta unos{' '}
                <strong>
                  <Cifra valor={coste} />
                </strong>{' '}
                al año.
              </p>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Si quisierais resolverlo</legend>
            <p className="pista">Opcional. Sirve para saber si ya se pueden pedir ofertas y qué ayudas mirar.</p>
            <div className="dos">
              <Campo id="presupuesto" etiqueta="Presupuesto posible">
                <select id="presupuesto" value={reto.presupuesto} onChange={cambiarReto('presupuesto')}>
                  <option value="">Elige</option>
                  {PRESUPUESTOS.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="fechaDecision" etiqueta="¿Cuándo podríais decidir?">
                <select id="fechaDecision" value={reto.fechaDecision} onChange={cambiarReto('fechaDecision')}>
                  <option value="">Elige</option>
                  {FECHAS.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="quienDecide" etiqueta="¿Quién decide?">
                <input
                  id="quienDecide"
                  placeholder="Cargo, no hace falta el nombre"
                  maxLength={120}
                  value={reto.quienDecide}
                  onChange={cambiarReto('quienDecide')}
                />
              </Campo>
              <Campo id="plantilla" etiqueta="Tamaño de la empresa">
                <select id="plantilla" value={reto.plantilla} onChange={cambiarReto('plantilla')}>
                  <option value="">Elige</option>
                  {PLANTILLAS.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="sector" etiqueta="Sector">
                <select id="sector" value={reto.sector} onChange={cambiarReto('sector')}>
                  <option value="">Elige</option>
                  {SECTORES.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="provincia" etiqueta="Provincia">
                <select id="provincia" value={reto.provincia} onChange={cambiarReto('provincia')}>
                  <option value="">Elige</option>
                  {PROVINCIAS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </Campo>
              <Campo id="yaComprometido" etiqueta="¿Habéis firmado o empezado algo ya?">
                <select id="yaComprometido" value={reto.yaComprometido} onChange={cambiarReto('yaComprometido')}>
                  <option value="">Elige</option>
                  <option value="no">No, nada todavía</option>
                  <option value="si">Sí</option>
                </select>
              </Campo>
            </div>
            {reto.yaComprometido === 'no' ? (
              <p className="consejo">
                Bien. Antes de firmar con nadie, comprobad las ayudas: algunas se pierden si el proyecto empieza antes
                de solicitarlas.
              </p>
            ) : null}
            <Campo id="intentos" etiqueta="¿Qué habéis probado y qué falló?">
              <textarea
                id="intentos"
                rows={2}
                maxLength={2000}
                value={reto.intentos}
                onChange={cambiarReto('intentos')}
              />
            </Campo>
          </fieldset>

          <fieldset>
            <legend>¿A quién respondemos?</legend>
            <div className="dos">
              <Campo id="nombre" etiqueta="Nombre" error={errores.nombre}>
                <input
                  {...conError('nombre')}
                  autoComplete="name"
                  value={contacto.nombre}
                  onChange={cambiarContacto('nombre')}
                />
              </Campo>
              <Campo id="empresa" etiqueta="Empresa" error={errores.empresa}>
                <input
                  {...conError('empresa')}
                  autoComplete="organization"
                  value={contacto.empresa}
                  onChange={cambiarContacto('empresa')}
                />
              </Campo>
              <Campo id="email" etiqueta="Correo" error={errores.email}>
                <input
                  {...conError('email')}
                  type="email"
                  autoComplete="email"
                  value={contacto.email}
                  onChange={cambiarContacto('email')}
                />
              </Campo>
              <Campo id="telefono" etiqueta="Teléfono (opcional)">
                <input
                  id="telefono"
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  value={contacto.telefono}
                  onChange={cambiarContacto('telefono')}
                />
              </Campo>
            </div>
            <label className="acepto">
              <input
                {...conError('aceptaContacto')}
                type="checkbox"
                checked={acepta}
                onChange={(e) => {
                  setAcepta(e.target.checked);
                  quitarError('aceptaContacto');
                }}
              />
              <span>
                Podéis usar estos datos para responderme sobre este reto. No se enseñan a ningún proveedor sin que yo lo
                autorice.
              </span>
            </label>
            {errores.aceptaContacto ? (
              <p className="error" id="aceptaContacto-error">
                {errores.aceptaContacto}
              </p>
            ) : null}
          </fieldset>

          {infoDatos}
          <button className="boton" type="submit" disabled={envio === 'enviando'}>
            {envio === 'enviando' ? 'Enviando…' : 'Enviar y recibir la hoja revisada'}
          </button>
          <div aria-live="polite">
            {envio === 'sin_conexion' ? (
              <p className="aviso">
                Esta es una versión de prueba: el formulario está bien relleno, pero no se ha enviado y Landu no ha
                recibido nada.
              </p>
            ) : null}
            {envio === 'error' ? (
              <p className="aviso mal">No ha llegado. Lo que has escrito sigue aquí; prueba otra vez en un momento.</p>
            ) : null}
          </div>
        </form>
      )}
      <Hoja
        titulo="Tu hoja"
        problema={problema}
        descripcion={reto.descripcion}
        valores={valores}
        coste={coste}
        pendientes={pendientes}
      />
    </div>
  );
}
