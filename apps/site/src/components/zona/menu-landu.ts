import type { MouseEvent } from 'react';
import type { EntradaMenu } from './Menu';
import type { NombreIcono } from './Piezas';

/** Los apartados de la página de Landu, en el orden del menú. */
const APARTADOS: [id: string, nombre: string, icono: NombreIcono, que: string][] = [
  ['retos', 'Retos', 'brujula', 'por preparar'],
  ['proyectos', 'Proyectos', 'carpeta', ''],
  ['empresas', 'Empresas', 'edificio', ''],
  ['mediaciones', 'Mediaciones', 'bocadillo', 'abiertas'],
  ['altas', 'Altas', 'persona', 'por decidir'],
];

/** El menú del equipo de Landu: los retos que llegan por la web y los apartados de la página de la plataforma. */
export function menuLandu({
  actual,
  avisos,
  alPulsar,
}: {
  /** `web` o el apartado que se está viendo. */
  actual: string;
  /** Lo que no esté aquí no se sabe, que no es lo mismo que cero. */
  avisos: Record<string, number>;
  alPulsar?: (id: string, e: MouseEvent) => void;
}): { principal: EntradaMenu[]; resto: EntradaMenu[] } {
  const entradas = APARTADOS.map(([id, nombre, icono, que]) => ({
    nombre,
    icono,
    href: `/panel/plataforma#${id}`,
    actual: actual === id,
    aviso: { cuantas: avisos[id] ?? 0, que },
    alPulsar: (e: MouseEvent) => alPulsar?.(id, e),
  }));
  return {
    principal: [
      {
        nombre: 'De la web',
        icono: 'bandeja',
        href: '/panel',
        actual: actual === 'web',
        aviso: { cuantas: avisos.web ?? 0, que: 'por revisar' },
      },
      ...entradas.slice(0, 3),
    ],
    // Altas se quita cuando se sabe que nadie pide entrar.
    resto: entradas.slice(3).filter((e) => e.nombre !== 'Altas' || avisos.altas !== 0),
  };
}
