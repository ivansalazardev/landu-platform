import type { FichaLicitacion, ListaLicitaciones } from '@landu/contracts';
import type { Licitacion, ResumenLicitacion } from '@landu/core';
import { euros } from './formato';

/** Dentro del alojamiento, la web puede llegar al servicio por otra dirección que el navegador. */
const base = () => (process.env.API_INTERNA || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
/** Se guarda 10 minutos. Si el servicio falla, se sigue enseñando lo último que respondió, tenga el tiempo que tenga. */
async function leer<T>(ruta: string): Promise<T | null> {
  const res = await fetch(`${base()}/licitaciones${ruta}`, { next: { revalidate: 600 } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Licitaciones: el servicio responde ${res.status}`);
  return (await res.json()) as T;
}
/** Lo guardado puede ser viejo: el plazo se vuelve a mirar en el momento de enseñarlo. */
export const siguenAbiertas = (lista: ResumenLicitacion[], ahora: Date) =>
  lista.filter((l) => new Date(l.cierra) > ahora);
export async function leerLista(ahora: Date): Promise<ListaLicitaciones> {
  const lista = (await leer<ListaLicitaciones>(''))!;
  return { ...lista, abiertas: siguenAbiertas(lista.abiertas, ahora) };
}
export async function leerFicha(ruta: string, ahora: Date): Promise<FichaLicitacion | null> {
  const ficha = await leer<FichaLicitacion>(`/${encodeURIComponent(ruta)}`);
  return ficha && { ...ficha, parecidas: siguenAbiertas(ficha.parecidas, ahora) };
}

export const rutaFicha = (l: Pick<Licitacion, 'ruta'>) => `/licitaciones/${l.ruta}`;

/** Termina en punto una sola vez: muchos organismos acaban en «S.A.». */
export const punto = (s: string) => (s.endsWith('.') ? s : `${s}.`);

const DIA = 86_400_000;
const falta = (cierra: string, ahora: string) => Date.parse(cierra) - Date.parse(ahora);
/** Se lee cada día. Si pasan más de tres sin conseguirlo, se avisa de que puede faltar algo. */
export const atrasada = (comprobada: string, ahora: Date) => ahora.getTime() - Date.parse(comprobada) > 3 * DIA;

export const IMPORTES = [
  ['', 'Cualquiera'],
  ['100000', 'Hasta 100.000 €'],
  ['500000', 'Hasta 500.000 €'],
  ['1000000', 'Hasta 1.000.000 €'],
] as const;
export const PLAZOS = [
  ['', 'Cualquiera'],
  ['15', 'En 15 días'],
  ['30', 'En 30 días'],
] as const;
export interface Filtro {
  texto: string;
  tecnologia: string;
  zona: string;
  importe: string;
  dias: string;
}
export const SIN_FILTRO: Filtro = { texto: '', tecnologia: '', zona: '', importe: '', dias: '' };

const opciones = (valores: string[]) =>
  [...new Set(valores)].sort((a, b) => a.localeCompare(b, 'es')).map((v) => [v, v] as const);
/** Los desplegables, con lo que hay en la lista. */
export const filtrosDe = (
  lista: ResumenLicitacion[],
): [Exclude<keyof Filtro, 'texto'>, string, (readonly [string, string])[]][] => [
  ['tecnologia', 'Tecnología', [['', 'Todas'], ...opciones(lista.map((l) => l.tecnologia))]],
  ['zona', 'Zona', [['', 'Todas'], ...opciones(lista.map((l) => l.zona))]],
  ['importe', 'Importe sin IVA', [...IMPORTES]],
  ['dias', 'Cierra', [...PLAZOS]],
];

const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function filtrar(lista: ResumenLicitacion[], f: Filtro, ahora: string): ResumenLicitacion[] {
  const palabras = llano(f.texto).split(/\s+/).filter(Boolean);
  return lista.filter((l) => {
    const todo = palabras.length ? llano([l.titulo, l.organismo, l.zona, l.tecnologia, l.encaja].join(' ')) : '';
    return (
      palabras.every((p) => todo.includes(p)) &&
      (!f.tecnologia || l.tecnologia === f.tecnologia) &&
      (!f.zona || l.zona === f.zona) &&
      (!f.importe || (l.importe !== null && l.importe <= Number(f.importe))) &&
      (!f.dias || (falta(l.cierra, ahora) > 0 && falta(l.cierra, ahora) <= Number(f.dias) * DIA))
    );
  });
}

/** Título y descripción de la ficha en los buscadores. */
export function paraBuscadores(l: Licitacion): { titulo: string; descripcion: string } {
  const largo = `${l.titulo}, ${l.organismo}`;
  const importe = l.importe === null ? '' : `${euros(l.importe)} sin IVA y `;
  return {
    titulo: largo.length <= 70 ? largo : `${l.titulo.slice(0, 57)} · Licitación`,
    descripcion: `Licitación de ${l.organismo}: ${importe}ofertas hasta el ${plazo(l.cierra)}. ${
      l.aportacion ? 'Qué piden, qué puntúa y para quién encaja.' : 'Datos del anuncio oficial.'
    }`,
  };
}

export function plazo(cierra: string): string {
  if (!cierra) return 'lo que diga el anuncio';
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Madrid',
  }).format(new Date(cierra));
}

export function quedan(cierra: string, ahora: string): string {
  const dias = Math.floor(falta(cierra, ahora) / DIA);
  if (dias < 1) return 'Cierra en menos de un día';
  return dias === 1 ? 'Queda 1 día' : `Quedan ${dias} días`;
}

/** Tiempo que queda, sobre 60 días, para dibujarlo como barra. */
export const parte = (cierra: string, ahora: string) =>
  Math.round(Math.min(100, Math.max(2, (falta(cierra, ahora) / DIA / 60) * 100)));
