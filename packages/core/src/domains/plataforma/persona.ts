/** Cuando lo que hace falta es una persona concreta: qué tiene que saber hacer y cómo lo demuestra. */
export interface PedidoPersona {
  habilidades: string[];
  /** Cuánto tiempo hace falta, con sus palabras: «dos días a la semana durante tres meses». */
  dedicacion: string;
  /** El caso sobre el que se pregunta. Vacío: el propio reto. */
  caso: string;
  preguntas: string[];
}
/** Algo que ya ha resuelto. Lo cuenta él: no está comprobado. */
export interface Caso {
  problema: string;
  solucion: string;
}
export interface Respuesta {
  pregunta: string;
  respuesta: string;
  /** Si la pregunta la hizo la IA al leer las anteriores. */
  ia: boolean;
}
/** Quién se presenta, tal como era al presentarse: lo que evalúa Landu es lo que ve después el cliente. */
export interface Candidato {
  anos: number;
  habilidades: string[];
  casos: Caso[];
  respuestas: Respuesta[];
}

/** Valen para casi cualquier reto. El cliente las cambia si quiere. */
export const PREGUNTAS_PRUEBA = [
  '¿Qué harías la primera semana y qué necesitarías de nosotros?',
  '¿Qué es lo que más puede fallar y cómo lo comprobarías pronto?',
  '¿Qué caso parecido has resuelto, qué parte hiciste tú y cómo quedó?',
] as const;
export const MAX_REPREGUNTAS = 3;
export const SIN_PERFIL = 'Completa tu perfil antes de presentarte: es lo que ve el cliente de ti.';

const VACIAS = new Set(
  'para como cada cuando desde hasta entre sobre todo toda todos todas este esta estos estas esos esas pero porque donde tiene tienen hacer hace hacen hacemos nuestro nuestra nuestros nuestras otro otra otros otras mucho mucha muchos muchas algo alguien empresa cliente clientes problema problemas solucion proyecto trabajo quedo ahora antes despues que los las del con por una uno unos unas sin mas muy son hay dia dias sus nos les era eran fue ser estar esta estan estaba todavia tambien bien mal vez veces tanto tan solo asi aqui'.split(
    ' ',
  ),
);
const palabras = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\d+#]+/u)
    .filter(Boolean);
/** «Pedidos» y «pedido», «bases» y «base», «APIs» y «API»: sin plural es lo mismo. */
const raiz = (p: string) => (p.length > 3 ? p.replace(/(?:es|s|e)$/, '') : p);
const clave = (t: string) => ` ${palabras(t).map(raiz).join(' ')} `;
/** Para comparar textos, sin la terminación: «tiramos» y «tiraba», «vende» y «vendía». */
const FINAL = /(?:amos|emos|imos|aban?|ian?|ando|iendo|[ai]d[ao]s?|[aei]r|an|en|[aeo]s?)$/;
const tallo = (p: string) => (p.length > 3 && p.replace(FINAL, '').length > 2 ? p.replace(FINAL, '') : p);
const conPeso = (t: string) =>
  new Set(
    palabras(t)
      .filter((p) => p.length > 2 && !VACIAS.has(p))
      .map(tallo),
  );
/** Dos palabras en común: con una sola coincide casi todo. */
const EN_COMUN = 2;

export interface Afinidad {
  /** De lo que se pide, lo que dice saber hacer. */
  habilidades: string[];
  casos: Caso[];
}
/**
 * En qué se parece lo que ha hecho alguien a lo que se busca. Compara palabras, sin IA. Solo sirve para ordenar y
 * explicar: no deja fuera a nadie.
 */
export function afinidad(
  r: { titulo: string; descripcion: string; persona: PedidoPersona | null },
  p: { habilidades: string[]; casos: Caso[] } | null,
): Afinidad {
  if (!p) return { habilidades: [], casos: [] };
  const sabe = [...p.habilidades, ...p.casos.flatMap((c) => [c.problema, c.solucion])].map(clave);
  const pedidas = r.persona?.habilidades ?? [];
  const reto = conPeso([r.titulo, r.descripcion, ...pedidas].join(' '));
  const comunes = (c: Caso) => [...conPeso(`${c.problema} ${c.solucion}`)].filter((x) => reto.has(x)).length;
  return {
    habilidades: pedidas.filter((h) => clave(h).trim() && sabe.some((s) => s.includes(clave(h)))),
    casos: p.casos
      .map((c) => ({ c, n: comunes(c) }))
      .filter((x) => x.n >= EN_COMUN)
      .sort((a, b) => b.n - a.n)
      .map((x) => x.c),
  };
}
/** Primero quien tiene casos parecidos y, a igualdad, quien sabe hacer más de lo que se pide. */
export const porAfinidad = (a: Afinidad, b: Afinidad) =>
  b.casos.length - a.casos.length || b.habilidades.length - a.habilidades.length;

export const textosPersona = (p: PedidoPersona | null) =>
  p ? [...p.habilidades, p.dedicacion, p.caso, ...p.preguntas] : [];
export const textosCandidato = (c: Candidato | null | undefined) =>
  c
    ? [
        ...c.habilidades,
        ...c.casos.flatMap((x) => [x.problema, x.solucion]),
        ...c.respuestas.flatMap((x) => [x.pregunta, x.respuesta]),
      ]
    : [];
