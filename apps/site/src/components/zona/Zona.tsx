'use client';

import { FALTAN_CONDICIONES, type Borrador, type InicioZona, type ListaLicitaciones, type Yo } from '@landu/contracts';
import { cierraPronto, type Parte } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RUTAS } from '@/lib/rutas';
import type { Adjunto, Encargo } from '@/lib/asistente';
import { ErrorZona, type ZonaApi } from '@/lib/zona-api';
import { recordar, seAcuerda } from '@/lib/recordar';
import { TOP } from '@/lib/zona-textos';
import { LanduLogo } from '../LanduLogo';
import { AceptarCondiciones } from './AceptarCondiciones';
import { Avisos } from './Avisos';
import { Asistente, olvidarCharlas } from './Asistente';
import { Ayudas } from './Ayudas';
import { Bienvenida } from './Bienvenida';
import { ConectarIA } from './ConectarIA';
import { Ir, NavegacionCtx } from './contexto';
import { Empresa, esAutonomo } from './Empresa';
import { useGuardado } from './Guardar';
import { Ideas } from './Ideas';
import { Inicio } from './Inicio';
import { Licitaciones } from './Licitaciones';
import { Pagos } from './Pagos';
import { PedirEnlace } from './PedirEnlace';
import { Menu, type EntradaMenu } from './Menu';
import type { NombreIcono } from './Piezas';
import { Proyecto } from './Proyecto';
import { Proyectos } from './Proyectos';
import { olvidarPruebas } from './Prueba';
import { Reto } from './Reto';
import { Retos } from './Retos';

const MENU: Record<Parte, [ruta: string, nombre: string, icono: NombreIcono][]> = {
  cliente: [
    ['', 'Inicio', 'casa'],
    ['ideas', 'Ideas', 'bombilla'],
    ['retos', 'Retos', 'brujula'],
    ['proyectos', 'Proyectos', 'carpeta'],
    ['pagos', 'Pagos', 'recibo'],
    ['ayudas', 'Ayudas', 'manos'],
    ['perfil', 'Mi empresa', 'edificio'],
  ],
  proveedor: [
    ['', 'Inicio', 'casa'],
    ['retos', 'Retos', 'brujula'],
    ['proyectos', 'Proyectos', 'carpeta'],
    ['licitaciones', 'Licitaciones', 'columnas'],
    ['pagos', 'Cobros', 'recibo'],
    ['perfil', 'Mi empresa', 'edificio'],
  ],
};
/** Quien solo propone ideas no tiene más pantallas que la suya. */
const MENU_EQUIPO: (typeof MENU)[Parte] = [['ideas', 'Tus ideas', 'bombilla']];
const menuDe = (yo: Yo) => (yo.papel === 'equipo' ? MENU_EQUIPO : MENU[yo.parte]);
const UNA_HORA = 3_600_000;
const TOP_VISTO = 'landu-top-visto';
const SALTADA = 'landu-bienvenida';

const laSalto = (d: InicioZona) => seAcuerda(SALTADA, d.yo);

/** Dice si ha pasado a ser Top Landu desde la última visita en este navegador. */
function esTopNuevo(d: InicioZona): boolean {
  try {
    const clave = `${TOP_VISTO}-${d.yo.empresaId}`;
    const antes = localStorage.getItem(clave);
    localStorage.setItem(clave, d.reputacion.top ? 'si' : 'no');
    return antes === 'no' && d.reputacion.top;
  } catch {
    return false;
  }
}

export function Zona({
  api,
  ruta,
  ir,
  href = (r) => `/zona/${r}`,
}: {
  api: ZonaApi;
  ruta: string;
  ir: (ruta: string) => void;
  href?: (ruta: string) => string;
}) {
  const [datos, setDatos] = useState<InicioZona | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'fuera' | 'condiciones' | 'error' | 'bien'>('cargando');
  const [noSale, setNoSale] = useState(false);
  const [subida, setSubida] = useState(false);
  const [conAsistente, setConAsistente] = useState(false);
  /** Cambia cuando algo se ha enviado desde el asistente: la pantalla abierta vuelve a pedir sus datos. */
  const [recarga, setRecarga] = useState(0);
  const [propuesta, setPropuesta] = useState<Extract<Borrador, { tipo: 'propuesta' }> | null>(null);
  const [encargo, setEncargo] = useState<Encargo | null>(null);
  const [semilla, setSemilla] = useState('');
  const [licitaciones, setLicitaciones] = useState<ListaLicitaciones | null | 'fallo'>(null);
  /** `null`: sale si el servicio dice que es la primera vez. «repaso» es quien la abre desde su cuenta. */
  const [guia, setGuia] = useState<'primera' | 'repaso' | false | null>(null);
  const cabeza = useRef<HTMLElement>(null);
  const primera = useRef(true);

  const cargar = useCallback(async () => {
    try {
      const d = await api.inicio();
      setDatos(d);
      setEstado('bien');
      if (esTopNuevo(d)) setSubida(true);
      return true;
    } catch (e) {
      if (e instanceof ErrorZona && e.estado === FALTAN_CONDICIONES) {
        setEstado('condiciones');
        return false;
      }
      const fuera = e instanceof ErrorZona && e.estado === 401;
      if (fuera) olvidarCharlas();
      setEstado(fuera ? 'fuera' : 'error');
      return false;
    }
  }, [api]);

  // Donde cabe al lado, el asistente ya está abierto. Si la persona lo cierra, sigue cerrado al moverse por la zona.
  useEffect(() => setConAsistente(window.matchMedia('(min-width: 1400px)').matches), []);
  // El equipo estaba en «Ideas»: quien guardó aquella dirección llega a la de ahora.
  const [abierta = '', proyectoId, pestana] = (ruta === 'ideas/equipo' ? 'perfil/equipo' : ruta).split('/');
  const seccion = datos?.yo.papel === 'equipo' && !abierta ? 'ideas' : abierta;
  // Las pestañas de la empresa enseñan los mismos datos: no se vuelven a pedir.
  const pantalla = seccion === 'perfil' ? seccion : `${seccion}/${proyectoId ?? ''}`;
  useEffect(() => void cargar(), [cargar, pantalla]);
  // Solo en el inicio: quien llega por un enlace a otra pantalla va a lo suyo, y la verá después.
  const bienvenida = guia ?? (datos?.bienvenida && !ruta && !laSalto(datos) ? 'primera' : false);
  // Empezada, no se cierra sola: al guardar el primer paso, el servicio puede decir que ya no hace falta.
  useEffect(() => {
    if (bienvenida) setGuia(bienvenida);
  }, [bienvenida]);
  const conLista = Boolean(bienvenida) || ['', 'licitaciones'].includes(seccion);
  // La lista es larga y cambia una vez al día: se pide al llegar a donde sale, y otra vez si falló o ha pasado una hora.
  const proveedor = datos?.yo.parte === 'proveedor';
  const leidas = useRef(0);
  useEffect(() => {
    if (!proveedor || Date.now() - leidas.current < UNA_HORA || !conLista) return;
    let sigue = true;
    api.licitaciones().then(
      (l) => {
        if (!sigue) return;
        leidas.current = Date.now();
        setLicitaciones(l);
      },
      // Si ya había una lista, se queda: es de hace un rato, no falsa.
      () => sigue && setLicitaciones((l) => l ?? 'fallo'),
    );
    return () => {
      sigue = false;
    };
  }, [api, proveedor, seccion, conLista]);
  const guardado = useGuardado(api, proveedor, pantalla);
  // Al cambiar de pantalla, el lector y el teclado siguen desde el contenido nuevo.
  useEffect(() => {
    if (primera.current) primera.current = false;
    // Entre pestañas no se mueve nada: lo que se acaba de pulsar sigue ahí.
    else if (!document.activeElement?.closest('.pestanas')) {
      window.scrollTo(0, 0);
      cabeza.current?.focus({ preventScroll: true });
    }
  }, [seccion, proyectoId]);

  const salir = async () => {
    try {
      await api.salir();
    } catch {
      setNoSale(true);
      return;
    }
    setNoSale(false);
    olvidarCharlas();
    olvidarPruebas();
    setDatos(null);
    setGuia(null);
    setEstado('fuera');
  };

  if (estado === 'fuera')
    return (
      <Mensaje titulo="Entra con tu enlace">
        <p>No hay ninguna sesión abierta en este navegador. Escribe tu correo y te enviamos un enlace para entrar.</p>
        <PedirEnlace api={api} />
      </Mensaje>
    );
  const sigueDentro = noSale ? (
    <p className="aviso mal" role="alert">
      No se ha podido cerrar la sesión y sigues dentro. Vuelve a pulsar «Salir».
    </p>
  ) : null;
  if (estado === 'condiciones')
    return (
      <main className="zona-mensaje">
        <LanduLogo />
        <AceptarCondiciones
          api={api}
          alAceptar={() => void cargar()}
          alFuera={() => setEstado('fuera')}
          alSalir={() => void salir()}
        />
        {sigueDentro}
      </main>
    );
  if (estado === 'error' && !datos)
    return (
      <Mensaje titulo="No hemos podido abrir tu zona">
        <button type="button" className="boton" onClick={() => void cargar()}>
          Probar otra vez
        </button>
      </Mensaje>
    );
  if (!datos)
    return (
      <main className="zona-mensaje" aria-busy="true">
        <p role="status">Abriendo tu zona…</p>
      </main>
    );

  const { yo } = datos;
  const porCerrar = (guardado.guardadas ?? [])
    .filter((g) => g.situacion === 'abierta' && cierraPronto(g.licitacion.cierra, new Date()))
    .map((g) => g.licitacion);
  const avisos: Record<string, EntradaMenu['aviso']> = {
    '': { cuantas: datos.tareas.length + datos.tareasRetos.length + porCerrar.length, que: 'pendientes' },
    ideas: { cuantas: datos.ideasPorDecidir, que: 'por decidir' },
  };
  const entradas = menuDe(yo).map(([r, nombre, icono]): EntradaMenu => ({
    ruta: r,
    // Quien trabaja por su cuenta no tiene una empresa aparte de sí mismo.
    ...(r === 'perfil' && esAutonomo(datos) ? { nombre: 'Mi perfil', icono: 'persona' } : { nombre, icono }),
    actual: seccion === r,
    aviso: avisos[r],
  }));
  const pedir = (texto: string) => {
    setEncargo({ texto });
    setConAsistente(true);
  };
  /** De una frase al reto escrito. Sin asistente, al formulario con esa frase puesta. */
  const contar = (texto: string, adjuntos: Adjunto[]) => {
    if (datos.asistente) {
      setEncargo({
        texto: texto
          ? `Quiero proponer un reto: ${texto}`
          : 'Quiero proponer un reto. Lo explican los archivos que adjunto.',
        adjuntos,
      });
      return setConAsistente(true);
    }
    setSemilla(texto);
    ir('ideas/nueva');
  };

  const acabar = (a?: string) => {
    setGuia(false);
    recordar(SALTADA, yo);
    window.scrollTo(0, 0);
    // Si no se guarda, la próxima vez se vuelve a enseñar: se puede saltar.
    if (datos.bienvenida) void api.ajustar({ bienvenida: true }).catch(() => undefined);
    if (a) ir(a);
  };
  const guiada = bienvenida ? (
    <Bienvenida
      api={api}
      datos={datos}
      licitaciones={licitaciones}
      contar={contar}
      alCambiar={cargar}
      terminar={acabar}
    />
  ) : null;
  if (bienvenida === 'primera') return <NavegacionCtx.Provider value={{ href, ir }}>{guiada}</NavegacionCtx.Provider>;

  return (
    <NavegacionCtx.Provider value={{ href, ir }}>
      {guiada}
      <a className="saltar" href="#contenido" hidden={Boolean(guiada)}>
        Saltar al contenido
      </a>
      {/* Al repasar cómo funciona, la zona se esconde sin cerrarse: lo que estaba a medias sigue ahí. */}
      <div className="zona con-menu" hidden={Boolean(guiada)}>
        <Menu
          nombre="Tu zona"
          inicio={RUTAS.inicio}
          principal={entradas.slice(0, 4)}
          resto={entradas.slice(4)}
          cuenta={{
            titulo: yo.empresa,
            persona: yo.persona,
            avisos: 'avisos',
            salir: () => void salir(),
            guia: () => setGuia('repaso'),
          }}
        />
        <main id="contenido" ref={cabeza} tabIndex={-1}>
          {sigueDentro}
          {subida ? (
            <div className="subida" role="status">
              <b>¡Ya eres {TOP}!</b>
              <span>Has cumplido todo lo que hace falta y los demás ya lo ven.</span>
              <Ir a="perfil/reputacion">Ver mi reputación</Ir>
              <button type="button" className="enlace" onClick={() => setSubida(false)}>
                Cerrar
              </button>
            </div>
          ) : null}
          {seccion === '' ? (
            <Inicio
              api={api}
              datos={datos}
              contar={contar}
              licitaciones={licitaciones}
              guardado={guardado}
              porCerrar={porCerrar}
            />
          ) : null}
          {seccion === 'ideas' && proyectoId === 'conectar' && datos.conexion ? (
            <ConectarIA api={api} direccion={datos.conexion} manda={yo.papel === 'responsable'} />
          ) : null}
          {seccion === 'ideas' && yo.parte === 'cliente' && proyectoId !== 'conectar' ? (
            <Ideas
              api={api}
              datos={datos}
              id={proyectoId}
              semilla={semilla}
              recarga={recarga}
              ir={ir}
              alCambiar={() => {
                setSemilla('');
                void cargar();
              }}
              contar={contar}
              pedir={datos.asistente ? pedir : null}
            />
          ) : null}
          {seccion === 'retos' && !proyectoId ? (
            <Retos datos={datos} api={api} alCambiar={() => void cargar()} />
          ) : null}
          {seccion === 'retos' && proyectoId ? (
            <Reto
              key={proyectoId}
              api={api}
              id={proyectoId}
              parte={yo.parte}
              ir={ir}
              alCambiar={cargar}
              recarga={recarga}
              preparada={propuesta?.retoId === proyectoId ? propuesta : null}
              alUsarla={() => setPropuesta(null)}
              asistente={datos.asistente}
              yo={yo}
            />
          ) : null}
          {seccion === 'ayudas' && yo.parte === 'cliente' ? (
            <Ayudas key={JSON.stringify(yo.datos)} empresa={yo.datos} />
          ) : null}
          {seccion === 'proyectos' && !proyectoId ? <Proyectos proyectos={datos.proyectos} parte={yo.parte} /> : null}
          {seccion === 'proyectos' && proyectoId ? (
            <Proyecto
              key={proyectoId}
              api={api}
              id={proyectoId}
              parte={yo.parte}
              pestana={pestana}
              alCambiar={cargar}
              recarga={recarga}
            />
          ) : null}
          {seccion === 'licitaciones' && yo.parte === 'proveedor' ? (
            <Licitaciones api={api} lista={licitaciones} perfil={yo.perfil} ruta={proyectoId} guardado={guardado} />
          ) : null}
          {seccion === 'pagos' ? <Pagos api={api} parte={yo.parte} /> : null}
          {seccion === 'perfil' && yo.papel === 'responsable' ? (
            <Empresa api={api} datos={datos} pestana={proyectoId} alCambiar={cargar} />
          ) : null}
          {seccion === 'avisos' ? <Avisos avisos={datos.avisos} api={api} alCambiar={() => void cargar()} /> : null}
          {seccion !== 'avisos' && menuDe(yo).every(([r]) => r !== seccion) ? (
            <>
              <h1>Esta página no existe</h1>
              <p>
                <Ir a="">Volver al inicio</Ir>
              </p>
            </>
          ) : null}
        </main>
        {datos.asistente ? (
          <Asistente
            key={yo.empresaId + (yo.personaId ?? yo.persona)}
            api={api}
            datos={datos}
            ruta={ruta}
            oculto={!conAsistente}
            mostrar={setConAsistente}
            alCambiar={() => {
              setRecarga((n) => n + 1);
              void cargar();
            }}
            encargo={encargo}
            alEncargar={() => setEncargo(null)}
            abrirIdea={(id) => {
              ir(`ideas/${id}`);
              if (window.matchMedia('(max-width: 1100px)').matches) setConAsistente(false);
            }}
            usarPropuesta={(b) => {
              setPropuesta(b);
              ir(`retos/${b.retoId}`);
              // En pantallas estrechas tapa el formulario.
              if (window.matchMedia('(max-width: 1100px)').matches) setConAsistente(false);
            }}
          />
        ) : null}
      </div>
    </NavegacionCtx.Provider>
  );
}

function Mensaje({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="zona-mensaje">
      <LanduLogo />
      <h1>{titulo}</h1>
      <div>{children}</div>
    </main>
  );
}
