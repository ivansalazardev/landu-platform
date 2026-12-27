import type { Caso, PedidoPersona } from './persona.js';
import { exige } from './proyecto.js';

/** Las condiciones con las que se busca a alguien de fuera. Deciden qué proveedores ven el reto. */
export interface Criterios {
  /** Si se busca contratar algo que ya existe, un proyecto a medida o lo mejor de cualquiera de los dos. */
  solucion: 'cualquiera' | 'aplicacion' | 'proyecto';
  ambito: 'zona' | 'nacional' | 'internacional';
  /** Solo con ámbito `zona`. No se enseñan a los proveedores: dirían dónde está el cliente. */
  provincias: string[];
  trabajo: 'cualquiera' | 'remoto' | 'presencial';
  tipo: 'cualquiera' | 'empresa' | 'freelance';
  experiencia: 'cualquiera' | 'senior';
  /** Cuándo hace falta empezar. Informa; no deja fuera a nadie. */
  inicio: 'cualquiera' | 'pronto' | 'trimestre';
}
export const CUALQUIERA: Criterios = {
  solucion: 'cualquiera',
  ambito: 'internacional',
  provincias: [],
  trabajo: 'cualquiera',
  tipo: 'cualquiera',
  experiencia: 'cualquiera',
  inicio: 'cualquiera',
};

export const FUERA_DE_ESPANA = 'fuera';
export const ANOS_SENIOR = 8;
/** Lo que un proveedor dice de sí mismo. */
export interface PerfilProveedor {
  ofrece: 'proyectos' | 'software' | 'ambos';
  tipo: 'empresa' | 'freelance';
  /** Una provincia o `FUERA_DE_ESPANA`. */
  provincia: string;
  trabajo: 'ambos' | 'remoto' | 'presencial';
  /** Años de experiencia. */
  anos: number;
  habilidades: string[];
  casos: Caso[];
}

/** Por qué un proveedor no entra en lo que se busca. Vacío si encaja. */
export function noEncaja(c: Criterios, p: PerfilProveedor | null): (keyof Criterios)[] {
  const fuera: (keyof Criterios)[] = [];
  const pide = (clave: keyof Criterios, libre: boolean, cumple: (p: PerfilProveedor) => boolean) => {
    // De quien no ha rellenado su perfil no se sabe si cumple.
    if (!libre && !(p && cumple(p))) fuera.push(clave);
  };
  pide('solucion', c.solucion === 'cualquiera', (x) =>
    ['ambos', c.solucion === 'aplicacion' ? 'software' : 'proyectos'].includes(x.ofrece),
  );
  pide('ambito', c.ambito === 'internacional', (x) =>
    c.ambito === 'zona' ? c.provincias.includes(x.provincia) : x.provincia !== FUERA_DE_ESPANA,
  );
  pide('trabajo', c.trabajo === 'cualquiera', (x) => x.trabajo === 'ambos' || x.trabajo === c.trabajo);
  pide('tipo', c.tipo === 'cualquiera', (x) => x.tipo === c.tipo);
  pide('experiencia', c.experiencia === 'cualquiera', (x) => x.anos >= ANOS_SENIOR);
  return fuera;
}
export const encaja = (c: Criterios, p: PerfilProveedor | null) => !noEncaja(c, p).length;

/** Deja los criterios sin contradicciones. */
export function revisarCriterios(c: Criterios, persona: PedidoPersona | null): Criterios {
  exige(c.ambito !== 'zona' || c.provincias.length, 'Elige al menos una provincia o amplía el ámbito.');
  // A una persona se la contrata como freelance. Da igual qué tipo de proveedor sea para lo demás.
  const soloPersonas = persona ? ({ solucion: 'cualquiera', tipo: 'freelance' } as const) : {};
  return { ...c, ...soloPersonas, provincias: c.ambito === 'zona' ? [...new Set(c.provincias)] : [] };
}

/** Lo que pide el cliente a Landu cuando decide buscar fuera. */
export interface Busqueda {
  /** Si lo que se busca es una persona concreta. */
  persona: PedidoPersona | null;
  criterios: Criterios;
  /** Si lo ven todos los que cumplen los criterios o solo los que se elijan. */
  paraTodos: boolean;
  /** Proveedores con los que ya ha trabajado. Reciben el reto aunque no cumplan los criterios. */
  invitados: string[];
  sector: string;
  /** Dónde está el problema. Los proveedores solo ven una zona amplia. */
  provincia: string;
  presupuesto: string;
  /** Lo que tiene que cumplir quien se presente: certificados, seguros, idiomas… */
  requisitos: string;
  /** Último día para recibir propuestas, AAAA-MM-DD. */
  proponerAntes: string;
}
