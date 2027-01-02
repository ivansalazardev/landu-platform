import type { InicioZona } from '@landu/contracts';
import type { Reputacion as Datos } from '@landu/core';
import { useMemo, type ReactNode } from 'react';
import type { ZonaApi } from '@/lib/zona-api';
import { cuantos, nota, TOP } from '@/lib/zona-textos';
import { Ir } from './contexto';
import { DatosEmpresa } from './DatosEmpresa';
import { Equipo } from './Equipo';
import { iniciales } from './iniciales';
import { MiPerfil } from './MiPerfil';
import { Emblema, Estrellas, Fama, Icono, MarcaTop, Vacio } from './Piezas';
import { Incidencias, Relaciones, Reputacion } from './Reputacion';

type Pestana = '' | 'reputacion' | 'incidencias' | 'relaciones' | 'equipo';
export const esAutonomo = ({ yo }: InicioZona) => yo.perfil?.tipo === 'freelance';

/** La empresa, aparte de la persona que entra: lo que cuenta de sí misma, cómo le va, con quién y quién la lleva. */
export function Empresa({
  api,
  datos,
  pestana = '',
  alCambiar,
}: {
  api: ZonaApi;
  datos: InicioZona;
  pestana?: string;
  /** Vuelve a pedir los datos. */
  alCambiar: () => Promise<unknown>;
}) {
  const { yo, reputacion: r, proyectos } = datos;
  const cliente = yo.parte === 'cliente';
  const pestanas: [Pestana, string, number][] = [
    ['', 'Perfil', 0],
    ['reputacion', 'Reputación', 0],
    ['incidencias', 'Incidencias', r.sinCerrar.length],
    ['relaciones', cliente ? 'Proveedores' : 'Clientes', 0],
    ...(cliente ? ([['equipo', 'Equipo', 0]] as const) : []).map(([a, b, c]): [Pestana, string, number] => [a, b, c]),
  ];
  const abierta = pestanas.some(([p]) => p === pestana) ? pestana : '';
  const enMarcha = proyectos.filter((p) => p.estado !== 'terminado' && p.estado !== 'cancelado').length;
  return (
    <>
      <header className="empresa">
        <span className="empresa-cara" aria-hidden="true">
          {iniciales(yo.empresa) || <Icono de="edificio" />}
        </span>
        <div className="empresa-nombre">
          <h1>{yo.empresa}</h1>
          {r.top ? <MarcaTop /> : null}
        </div>
        <dl className="empresa-cifras">
          <Cifra nombre="Nota" pie={pieDeNota(r)}>
            {r.nota === null ? '–' : nota(r.nota)}
            {r.nota === null ? null : <Estrellas nota={r.nota} />}
          </Cifra>
          <Cifra nombre={cliente ? 'Revisiones a tiempo' : 'Entregas a tiempo'} pie="En el último año">
            {r.aTiempo.porcentaje === null ? '–' : `${r.aTiempo.porcentaje} %`}
          </Cifra>
          <Cifra nombre="Proyectos" pie={`${enMarcha} en marcha`}>
            {proyectos.length}
          </Cifra>
        </dl>
      </header>
      <nav className="pestanas" aria-label="Tu empresa">
        {pestanas.map(([p, nombre, avisos]) => (
          <Ir key={p} a={p ? `perfil/${p}` : 'perfil'} actual={p === abierta}>
            {nombre}
            {avisos ? (
              <span className="globo">
                {avisos}
                <span className="solo-lector"> abiertas</span>
              </span>
            ) : null}
          </Ir>
        ))}
      </nav>
      {abierta === '' ? (
        <div className="empresa-perfil">
          {cliente ? (
            <DatosEmpresa key={JSON.stringify(yo.datos)} datos={yo.datos} api={api} alGuardar={alCambiar} />
          ) : (
            <MiPerfil
              key={JSON.stringify(yo.perfil)}
              perfil={yo.perfil}
              api={api}
              alGuardar={alCambiar}
              retos={yo.enRevision ? null : encajan(datos)}
            />
          )}
          <aside>
            <AsiTeVen datos={datos} />
            {r.camino ? (
              <Ir a="perfil/reputacion" className="hacia">
                <Emblema progreso={r.camino.progreso} tamano={56} />
                <span>
                  <b>Tu camino a {TOP}</b>
                  <span>{r.camino.progreso} %</span>
                </span>
              </Ir>
            ) : null}
          </aside>
        </div>
      ) : null}
      {abierta === 'reputacion' ? <Reputacion r={r} /> : null}
      {abierta === 'incidencias' ? <Incidencias r={r} /> : null}
      {abierta === 'relaciones' ? <Relaciones api={api} parte={yo.parte} /> : null}
      {abierta === 'equipo' && yo.enRevision ? (
        <Vacio>Estamos revisando tu cuenta. Te avisaremos por correo cuando puedas invitar a tu equipo.</Vacio>
      ) : abierta === 'equipo' ? (
        <Equipo api={api} />
      ) : null}
    </>
  );
}

/** Retos abiertos que puede ver un proveedor. */
export const encajan = ({ retos }: InicioZona) =>
  retos.filter((x) => x.situacion === 'invitado' || x.situacion === 'disponible').length;

const pieDeNota = (r: Datos) =>
  r.valoraciones
    ? `${cuantos(r.valoraciones, 'valoración', 'valoraciones')}${
        r.faltan ? `. ${r.faltan === 1 ? 'Falta' : 'Faltan'} ${r.faltan} para que la vean los demás.` : ''
      }`
    : 'Llega con tu primera valoración';

const Cifra = ({ nombre, pie, children }: { nombre: string; pie: string; children: ReactNode }) => (
  <div>
    <dt>{nombre}</dt>
    <dd>
      <b>{children}</b>
      <span>{pie}</span>
    </dd>
  </div>
);

/** Lo mismo que ve la otra parte, en los dos momentos en los que cambia. */
function AsiTeVen({ datos: { yo, reputacion: r } }: { datos: InicioZona }) {
  const cliente = yo.parte === 'cliente';
  const publica = useMemo(
    () => ({ nota: r.faltan ? null : r.nota, valoraciones: r.valoraciones, top: r.top }),
    [r.faltan, r.nota, r.valoraciones, r.top],
  );
  return (
    <section aria-labelledby="asi-te-ven" className="asi-te-ven">
      <h2 id="asi-te-ven">{cliente ? 'Así te ven los proveedores' : 'Así te ven los clientes'}</h2>
      <div className="como-te-ven">
        <h3>{cliente ? 'Antes de que elijas a uno' : 'Antes de elegirte'}</h3>
        <span className="empresa-cara anonima" aria-hidden="true">
          <Icono de="candado" />
        </span>
        <div>
          <b>{cliente ? 'Cliente confidencial' : 'Proveedor'}</b>
          {r.top ? <MarcaTop /> : <span>Sin tu nombre ni tu nota</span>}
        </div>
      </div>
      <div className="como-te-ven">
        <h3>{cliente ? 'El que elijas' : 'Cuando te eligen'}</h3>
        <span className="empresa-cara" aria-hidden="true">
          {iniciales(yo.empresa) || <Icono de="edificio" />}
        </span>
        <div>
          <b>{yo.empresa}</b>
          <Fama de={publica} />
        </div>
      </div>
    </section>
  );
}
