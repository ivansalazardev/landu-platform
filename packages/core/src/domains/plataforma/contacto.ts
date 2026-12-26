/**
 * Pistas para saltarse a Landu en un texto libre. No lo caza todo («arroba», «punto com»): por eso, además,
 * una persona de Landu lee lo que se cruzan cliente y proveedor antes de que se elijan.
 */
const CORREO = /[\w.+-]+\s*(@|\(at\)|\[at\]|\barroba\b)\s*[\w-]+/i;
const WEB = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(com|es|eus|cat|gal|net|org|io|eu|info|biz|tech|ai|app|dev)\b/i;
/** Nueve cifras españolas, juntas o separadas, con o sin prefijo. Un importe no empieza así ni lleva nueve cifras. */
const TELEFONO = /(?<![\d.,])(?:(?:\+|00)\s?34[\s.-]?)?[6-9](?:[\s.-]?\d){8}(?![\d])/;
const FORMA = /\b(s\.?\s?l\.?\s?u?\.?|s\.?\s?a\.?\s?u?\.?|s\.?\s?coop\.?|slu|sau|sociedad limitada|sociedad anonima)$/;

const llano = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const letras = (t: string) =>
  llano(t)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export type Pista = 'correo' | 'web' | 'telefono' | 'nombre';
/** `nombres`: los de las empresas que no se pueden desvelar todavía. */
export function pistas(texto: string, nombres: string[] = []): Pista[] {
  const lista: Pista[] = [];
  if (CORREO.test(texto)) lista.push('correo');
  if (WEB.test(texto)) lista.push('web');
  if (TELEFONO.test(texto)) lista.push('telefono');
  const entero = ` ${letras(texto)} `;
  const sinForma = nombres.map((n) => letras(llano(n).replace(FORMA, ''))).filter((n) => n.length > 2);
  if (sinForma.some((n) => entero.includes(` ${n} `))) lista.push('nombre');
  return lista;
}
