'use client';

import { PLANES, type Interesado, type RetoPanel } from '@landu/contracts';
import { calcularCosteAnual } from '@landu/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { euros } from '@/lib/formato';
import { ErrorApi, panelApi, type PanelApi } from '@/lib/panel-api';
import { PROBLEMAS } from '@/lib/problemas';
import { RUTAS } from '@/lib/rutas';
import { ordenar, revisionInicial, situacion, type Situacion } from '@/lib/revision';
import { Entrada } from './PanelEntrada';
import { FichaReto, type FichaHandle } from './FichaReto';
import { Menu } from './zona/Menu';
import { menuLandu } from './zona/menu-landu';

const SESION = 'landu-panel-sesion';
const TEXTO: Record<Situacion, string> = {
  fuera_de_plazo: 'Fuera de plazo',
  pendiente: 'Por revisar',
  entregada: 'Hoja preparada',
  archivado: 'Archivado',
};
const corta = (iso: string) =>
  new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));

/** `api` se puede cambiar para enseñar el panel con datos inventados. */
export function Panel({ api = panelApi, sesionInicial = '' }: { api?: PanelApi; sesionInicial?: string }) {
  const [sesion, setSesion] = useState(sesionInicial);
  const [retos, setRetos] = useState<RetoPanel[] | null>(null);
  const [interesados, setInteresados] = useState<Interesado[]>([]);
  const [elegido, setElegido] = useState<string | null>(null);
  const [verArchivados, setVerArchivados] = useState(false);
  const [aviso, setAviso] = useState('');
  const ficha = useRef<FichaHandle>(null);

  useEffect(() => {
    try {
      setSesion((s) => s || sessionStorage.getItem(SESION) || '');
    } catch {
      // Sin almacenamiento hay que volver a entrar al recargar.
    }
  }, []);

  const salir = useCallback((motivo = '') => {
    try {
      sessionStorage.removeItem(SESION);
    } catch {
      // Nada que limpiar.
    }
    setSesion('');
    setRetos(null);
    setInteresados([]);
    setElegido(null);
    setAviso(motivo);
  }, []);

  const fallo = useCallback(
    (e: unknown) => {
      if (e instanceof ErrorApi && e.estado === 401) salir('La sesión ha caducado. Vuelve a entrar.');
      else setAviso('No se ha podido completar. Prueba otra vez en un momento.');
    },
    [salir],
  );

  const cargar = useCallback(async () => {
    try {
      const lista = await api.listar(sesion);
      setRetos(lista);
      setAviso('');
      setElegido((id) => id ?? ordenar(lista).find((r) => !r.archivado)?.id ?? null);
    } catch (e) {
      fallo(e);
    }
  }, [api, sesion, fallo]);

  useEffect(() => {
    if (!sesion) return;
    void cargar();
    // Aparte: si falla, los retos se siguen atendiendo.
    void api.interesados(sesion).then(setInteresados, () => undefined);
  }, [api, sesion, cargar]);

  async function entrar(clave: string) {
    try {
      const nueva = await api.entrar(clave);
      try {
        sessionStorage.setItem(SESION, nueva);
      } catch {
        // Sirve para esta visita.
      }
      setAviso('');
      setSesion(nueva);
    } catch (e) {
      const estado = e instanceof ErrorApi ? e.estado : -1;
      setAviso(
        estado === 401
          ? 'Esa clave no es correcta.'
          : estado === 429
            ? 'Demasiados intentos. Espera 10 minutos.'
            : 'No se ha podido conectar con el servicio.',
      );
    }
  }

  if (!sesion) return <Entrada entrar={entrar} aviso={aviso} />;

  const cambiar = (r: RetoPanel) => setRetos((l) => l?.map((x) => (x.id === r.id ? r : x)) ?? null);
  const abrir = async (id: string) => {
    if (id === elegido) return;
    // Lo que esté a medias se guarda antes de cambiar de reto.
    if (ficha.current && !(await ficha.current.guardarSiHaceFalta())) return;
    setElegido(id);
  };
  const visibles = ordenar(retos ?? []).filter((r) => verArchivados || !r.archivado);
  const archivados = (retos ?? []).filter((r) => r.archivado).length;
  const actual = retos?.find((r) => r.id === elegido);
  const porRevisar = (retos ?? []).filter((r) => ['pendiente', 'fuera_de_plazo'].includes(situacion(r))).length;

  return (
    <div className="panel con-menu">
      <Menu
        nombre="Landu"
        inicio={RUTAS.inicio}
        {...menuLandu({ actual: 'web', avisos: { web: porRevisar } })}
        alSalir={(href, e) => {
          // Lo que esté a medias se guarda antes de salir.
          if (!ficha.current) return;
          e.preventDefault();
          void ficha.current.guardarSiHaceFalta().then((bien) => {
            if (bien) location.assign(href);
          });
        }}
        cuenta={{ titulo: 'Equipo de Landu', salir: () => salir() }}
      />
      <div>
        <header className="panel-cabecera">
          <h1>{retos ? (porRevisar === 1 ? '1 reto por revisar' : `${porRevisar} retos por revisar`) : 'Retos'}</h1>
          <button type="button" className="enlace" onClick={() => void cargar()}>
            Actualizar
          </button>
        </header>
        {aviso ? (
          <p className="aviso mal panel-aviso" role="alert">
            {aviso}
          </p>
        ) : null}
        <div className="panel-cuerpo">
          <nav aria-label="Retos recibidos">
            {retos && visibles.length === 0 ? (
              <p className="pista-panel">Todavía no ha llegado ningún reto. Aparecerán aquí, por orden de plazo.</p>
            ) : null}
            <ul>
              {visibles.map((r) => {
                const s = situacion(r);
                const rev = revisionInicial(r);
                const coste = calcularCosteAnual(r.reto.problema, rev.cifras);
                return (
                  <li key={r.id}>
                    <button type="button" aria-current={r.id === elegido} onClick={() => void abrir(r.id)}>
                      <b>{r.reto.empresa}</b>
                      <span>
                        {PROBLEMAS[r.reto.problema].nombre}
                        {coste === null ? '' : `, ${euros(coste)} al año`}
                      </span>
                      <span className={`marca ${s}`}>
                        {TEXTO[s]}
                        {s === 'pendiente' || s === 'fuera_de_plazo' ? `, ${corta(r.responderAntes)}` : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {archivados > 0 ? (
              <button type="button" className="enlace" onClick={() => setVerArchivados((v) => !v)}>
                {verArchivados ? 'Ocultar archivados' : `Ver archivados (${archivados})`}
              </button>
            ) : null}
            {interesados.length > 0 ? (
              <details className="interesados">
                <summary>Quieren novedades ({interesados.length})</summary>
                <p>Han pedido un plan y han dado permiso para recibir novedades.</p>
                <ul>
                  {interesados.map((i) => (
                    <li key={`${i.correo}${i.desde}`}>
                      <b>{i.correo}</b>
                      <span>
                        {PLANES[i.plan]}, {corta(i.desde)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </nav>
          {actual ? (
            <FichaReto
              key={actual.id}
              ref={ficha}
              fila={actual}
              api={api}
              sesion={sesion}
              cambiar={cambiar}
              fallo={fallo}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
