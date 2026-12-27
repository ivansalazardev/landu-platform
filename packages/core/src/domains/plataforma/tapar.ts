/**
 * Los datos personales no llegan a los modelos de IA. Antes de salir, los nombres conocidos y los datos de contacto se
 * cambian por marcas; al volver, se ponen otra vez. Un nombre que nadie haya dado de alta y alguien escriba en un texto
 * libre no se puede reconocer: por eso los mensajes entre empresas no se envían nunca.
 */
const DATOS = [
  /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu,
  /\b[A-Z]{2}\d{2}(?:[ -]?[A-Z\d]{4}){3,7}(?:[ -]?[A-Z\d]{1,3})?\b/gi,
  /\b(?:\d{8}|[XYZ]\d{7})[ -]?[A-Z]\b/gi,
  // De fuera, con su prefijo. Después, los españoles, con o sin él.
  /(?<![\d.,])(?:\+|00)\s?[1-9](?:[\s.()-]{0,2}\d){7,13}(?!\d)/g,
  /(?<![\d.,])\(?[6-9](?:[\s.()-]{0,2}\d){8}(?!\d)/g,
];
const FORMA = /[\s,]+(?:s\.?\s?l\.?\s?u?\.?|s\.?\s?a\.?\s?u?\.?|s\.?\s?coop\.?)$/i;
const MARCA = /\[\[(\d+)\]\]/g;
const PARTICULAS = new Set([
  'de',
  'del',
  'la',
  'las',
  'lo',
  'los',
  'el',
  'y',
  'e',
  'i',
  'da',
  'do',
  'dos',
  'van',
  'von',
]);

/** Con tildes o sin ellas es el mismo nombre. */
const VARIANTES: Record<string, string> = {
  a: 'aáàäâã',
  e: 'eéèëê',
  i: 'iíìïî',
  o: 'oóòöôõ',
  u: 'uúùüû',
  n: 'nñ',
  c: 'cç',
};
const letra = (l: string) => {
  const base = l.normalize('NFD').replace(/\p{M}/gu, '');
  const v = VARIANTES[base.toLowerCase()];
  if (v) return `[${base === base.toLowerCase() ? v : v.toUpperCase()}]`;
  return l.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
};
const literal = (t: string) =>
  t
    .split(/\s+/)
    .map((palabra) => [...palabra].map(letra).join(''))
    .join('\\s+');
const suelta = (t: string, opciones: string) => new RegExp(`(?<![\\p{L}\\d])${literal(t)}(?![\\p{L}\\d])`, opciones);
const limpios = (nombres: string[]) => nombres.map((n) => n.normalize('NFC').trim()).filter(Boolean);
const palabras = (nombre: string) => nombre.split(/\s+/).filter((p) => !PARTICULAS.has(p.toLowerCase()));

export interface Tapador {
  /** Nombres que a partir de ahora no pueden salir. */
  empresas(nombres: string[]): void;
  personas(nombres: string[]): void;
  /** Los que esta persona todavía no puede saber: vuelven tal como estaban escritos, sin completar ni confirmar nada. */
  ocultos(empresas: string[], personas: string[]): void;
  tapar(texto: string): string;
  destapar(texto: string): string;
}

export function crearTapador(): Tapador {
  const originales: string[] = [];
  const reglas: { busca: RegExp; pone: string | null; largo: number }[] = [];
  const marca = (original: string) => {
    const i = originales.indexOf(original);
    return `[[${i < 0 ? originales.push(original) : i + 1}]]`;
  };
  const regla = (texto: string, pone: string | null, comoSea = true) => {
    // Con una o dos letras, solo si está escrito igual: «3M» es una empresa; «si», no.
    const opciones = comoSea && texto.length > 2 ? 'giu' : 'gu';
    const busca = suelta(texto, opciones);
    if (texto.length < 2 || reglas.some((r) => r.busca.source === busca.source && r.busca.flags === busca.flags))
      return;
    reglas.push({ busca, pone, largo: texto.length });
    // Primero los más largos: «Acme Norte» antes que «Acme».
    reglas.sort((a, b) => b.largo - a.largo);
  };
  const deEmpresa = (n: string, pone: string | null) => {
    regla(n, pone);
    regla(n.replace(FORMA, ''), pone);
  };
  const dePersona = (n: string, visible: boolean) => {
    regla(n, visible ? n : null);
    // Los apellidos sueltos, solo con su mayúscula: «Fuente» es una persona; «fuente», no.
    palabras(n).forEach((p, i) => {
      const palabra = p[0]!.toUpperCase() + p.slice(1);
      regla(palabra, visible ? palabra : null, i === 0);
    });
  };
  /** Lo que ya es una marca no se vuelve a mirar. Un identificador de la plataforma, tampoco: parece un IBAN. */
  const fueraDeMarcas = (texto: string, cambia: (t: string) => string) =>
    texto
      .split(/(\[\[\d+\]\]|\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b)/i)
      .map((t, i) => (i % 2 ? t : cambia(t)))
      .join('');
  return {
    empresas: (nombres) => limpios(nombres).forEach((n) => deEmpresa(n, n)),
    personas: (nombres) => limpios(nombres).forEach((n) => dePersona(n, true)),
    ocultos(empresas, personas) {
      limpios(empresas).forEach((n) => deEmpresa(n, null));
      limpios(personas).forEach((n) => dePersona(n, false));
    },
    tapar(texto) {
      // Quien escriba una marca a mano no puede hacerla pasar por un dato.
      let t = texto.normalize('NFC').replace(MARCA, '($1)');
      for (const d of DATOS) t = fueraDeMarcas(t, (x) => x.replace(d, (hallado) => marca(hallado)));
      for (const r of reglas) t = fueraDeMarcas(t, (x) => x.replace(r.busca, (hallado) => marca(r.pone ?? hallado)));
      return t;
    },
    destapar: (texto) => texto.replace(MARCA, (m, n: string) => originales[Number(n) - 1] ?? m),
  };
}
