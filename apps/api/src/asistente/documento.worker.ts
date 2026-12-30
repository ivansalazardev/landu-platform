import { writeFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';

/**
 * Saca el texto de un documento. Va en un proceso aparte, con el tiempo y la memoria limitados: un archivo raro o hecho a
 * mala idea no puede parar el servicio.
 */
const MB = 1024 * 1024;
const PAGINAS = 40;
const DIAPOSITIVAS = 80;
const FILAS = 30;
const COLUMNAS = 20;
const HOJAS = 6;

const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** De una lista de clientes o empleados, a la IA le basta saber que la hay. */
const PERSONAL =
  /nombre(?!.*(producto|articulo|pieza|maquina|proceso|archivo))|apellid|client|contacto|persona|emplead|trabajador|operari|comercial|vendedor|tecnico|conductor|chofer|repartidor|transportista|encargad|supervisor|jefe|titular|destinatari|remitente|solicitante|firma|autor|paciente|alumno|socio|inquilino|propietari|responsable|usuario|razon social|empresa|proveedor|compania|correo|e-?mail|telefono|\btel\b|\btlf|movil|\bdni\b|\bni[ef]\b|\bcif\b|pasaporte|matricula|direccion|domicilio|iban|cuenta|nacimiento/;
/** Una empresa se reconoce aunque la columna se llame de cualquier manera. */
const SOCIEDAD = /[\s,](s\.?\s?l\.?(\s?[up]\.?)?|s\.?\s?a\.?(\s?u\.?)?|s\.?\s?coop\.?|c\.?\s?b\.?|gmbh|ltd|inc)\.?$/i;
/** Hay más de lo que se da. */
let cortado = false;

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const sinEntidades = (s: string) =>
  s.replace(
    /&(?:#x([\da-f]{1,6})|#(\d{1,7})|(amp|lt|gt|quot|apos));/gi,
    (_, hex?: string, dec?: string, n?: string) => {
      if (n) return ENTIDADES[n.toLowerCase()]!;
      const c = hex ? parseInt(hex, 16) : Number(dec);
      return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
    },
  );
/** Lo que hay entre `<nombre …>` y `</nombre>`, sin construir el árbol del documento. */
function* trozos(xml: string, nombre: string): Generator<{ atributos: string; dentro: string }> {
  const abre = new RegExp(`<${nombre}((?:[\\s/][^>]*)?)>`, 'g');
  for (let m = abre.exec(xml); m; m = abre.exec(xml)) {
    if (m[1]!.endsWith('/')) {
      yield { atributos: m[1]!, dentro: '' };
      continue;
    }
    const fin = xml.indexOf(`</${nombre}>`, abre.lastIndex);
    if (fin < 0) return;
    yield { atributos: m[1]!, dentro: xml.slice(abre.lastIndex, fin) };
    abre.lastIndex = fin;
  }
}
const textos = (xml: string, nombre: string) =>
  sinEntidades([...trozos(xml, nombre)].map((t) => t.dentro.replace(/<[^>]*>/g, '')).join(''));
const conEntidades = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const parrafos = (xml: string, fin: string, nombre: string) =>
  xml
    .split(fin)
    .map((p) => textos(p, nombre))
    .filter((p) => p.trim())
    .join('\n');

/** Solo las partes que hacen falta, y ninguna que al abrirse ocupe demasiado. */
function abrir(bytes: Uint8Array, quiere: (nombre: string) => boolean) {
  let queda = 60 * MB;
  const partes = unzipSync(bytes, {
    filter: (f) => {
      if (!quiere(f.name)) return false;
      const cabe = f.originalSize <= 30 * MB && (queda -= f.originalSize) >= 0;
      if (!cabe) cortado = true;
      return cabe;
    },
  });
  return { nombres: Object.keys(partes), parte: (n: string) => (partes[n] ? strFromU8(partes[n]) : '') };
}
const numero = (n: string) => Number(/(\d+)\.xml$/.exec(n)?.[1] ?? 0);
/** Los primeros. De los demás se dice cuántos son. */
function primeros<T>(todos: T[], tope: number, que: string, leer: (x: T) => string): string {
  const leidos = todos.slice(0, tope).map(leer).filter(Boolean);
  if (leidos.length && todos.length > tope) {
    cortado = true;
    leidos.push(`(y ${todos.length - tope} ${que} más)`);
  }
  return leidos.join('\n\n');
}

const DATO = /^[\d\s.,:/%€+-]*\d[\d\s.,:/%€+-]*$/;
/** Títulos corrientes que no dicen nada de nadie. Entera la celda: «Zona» sí, «Bodegas Zona» no. */
const CORRIENTE =
  /^((numero|n[ºo°.]*|total|tipo|fecha|hora|media)( de)? )?(cajas?|cantidad(es)?|importes?|total(es)?|fechas?|horas?|dias?|mes(es)?|ano|estado|pedidos?|unidades|uds?\.?|precios?|costes?|euros|kg|peso|zonas?|tipos?|motivos?|incidencias?|descripcion|detalles?|observaciones|comentarios|notas|productos?|articulos?|referencia|codigo|maquinas?|turnos?|lineas?|errores|fallos|averias?|prioridad|duracion|tiempo|provincia|pais|sector|servicios?|tareas?|visitas?|llamadas?)$/;
/** El nombre de un dato personal, no el dato: «Teléfono» se puede enseñar. */
const etiqueta = (c: string) =>
  CORRIENTE.test(llano(c)) || (PERSONAL.test(llano(c)) && /^\S+$|^raz[oó]n social$/i.test(c));
/**
 * Las primeras filas dicen cómo es una tabla. Los datos de personas no salen: se tapa lo que hay debajo de cada título
 * que hable de ellas y, en las fichas, lo que hay a su derecha. Los títulos pueden no estar en la primera fila. Ante la
 * duda, se tapa.
 */
function tabla(filas: string[][], total: number): string {
  if (total > filas.length || filas.some((f) => f.length > COLUMNAS)) cortado = true;
  const con = filas.map((f) => f.slice(0, COLUMNAS).map((c) => c.replace(/\s+/g, ' ').trim()));
  const llenas = (f: string[]) => f.filter(Boolean).length;
  const lista = con.every((f) => llenas(f) <= 1);
  const estrecha = con.every((f) => llenas(f) <= 2);
  const desde = new Map<number, number>();
  const tapar = new Set<string>();
  con.forEach((f, n) => {
    // Un rótulo encima de la tabla, como «Listado de clientes», no es el título de una columna.
    if (llenas(f) < 2 && !lista) return;
    f.forEach((c, i) => {
      if (!c || c.length > 60 || !PERSONAL.test(llano(c))) return;
      if (n < 10 && !desde.has(i)) desde.set(i, n);
      const lado = f.findIndex((x, k) => k > i && x);
      // Debajo de su título ya es un dato, como «Cliente 12»: la cifra de al lado no es suya.
      if (n > (desde.get(i) ?? n) && !etiqueta(c) && DATO.test(f[lado] ?? '')) return;
      if (lado > 0 && !etiqueta(f[lado]!) && (n > 0 || estrecha || f.some((x) => DATO.test(x))))
        tapar.add(`${n} ${lado}`);
    });
  });
  const lineas = con.map((f, n) =>
    f
      .map((c, i) => {
        const debajo = n > (desde.get(i) ?? Infinity) && !etiqueta(c);
        return c && (debajo || tapar.has(`${n} ${i}`) || SOCIEDAD.test(c)) ? '[dato personal]' : c;
      })
      .join(' | '),
  );
  if (total > filas.length) lineas.push(`(y ${total - filas.length} filas más)`);
  return lineas.filter((l) => l.replace(/[\s|]/g, '')).join('\n');
}

/**
 * Las tablas de un documento, en su sitio y ya tapadas. De la última a la primera: así, una tabla dentro de otra se lee
 * antes que la de fuera.
 */
function conTablas(
  xml: string,
  abre: string,
  cierra: string,
  filas: (t: string) => string[][],
  poner: (t: string) => string,
) {
  const abiertas = [...xml.matchAll(new RegExp(`<${abre}[\\s>]`, 'g'))].map((m) => m.index).reverse();
  for (const i of abiertas) {
    const fin = xml.indexOf(`</${cierra}>`, i);
    if (fin < 0) continue;
    const todas = filas(xml.slice(i, fin)).filter((f) => f.some(Boolean));
    xml =
      xml.slice(0, i) +
      poner(conEntidades(tabla(todas.slice(0, FILAS), todas.length))) +
      xml.slice(fin + cierra.length + 3);
  }
  return xml;
}

function csv(texto: string): string {
  // El que parte en las mismas columnas más líneas: en una descripción puede haber muchas comas.
  const muestra = texto
    .slice(0, 20_000)
    .replace(/"(?:[^"]|"")*"/g, '')
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, FILAS);
  const iguales = (sep: string) => {
    const veces = new Map<number, number>();
    for (const l of muestra) {
      const n = l.split(sep).length - 1;
      if (n) veces.set(n, (veces.get(n) ?? 0) + 1);
    }
    return Math.max(0, ...veces.values());
  };
  const separador = [';', '\t', '|', ','].sort((a, b) => iguales(b) - iguales(a))[0]!;
  const filas: string[][] = [[]];
  let celda = '';
  let entre = false;
  let i = 0;
  for (; i < texto.length && filas.length <= FILAS; i++) {
    const c = texto[i]!;
    if (entre) {
      if (c !== '"') celda += c;
      else if (texto[i + 1] === '"') celda += texto[i++];
      else entre = false;
    } else if (c === '"' && !celda) entre = true;
    else if (c === separador || c === '\n') {
      filas.at(-1)!.push(celda);
      celda = '';
      if (c === '\n') filas.push([]);
    } else celda += c;
  }
  if (celda) filas.at(-1)!.push(celda);
  const leidas = filas.filter((f) => f.length).slice(0, FILAS);
  const resto = texto
    .slice(i)
    .split('\n')
    .filter((l) => l.trim()).length;
  return tabla(leidas, leidas.length + resto);
}

/** En un texto también hay tablas: varias líneas seguidas partidas por lo mismo. */
function conTablasDeTexto(texto: string): string {
  const salen: string[] = [];
  let grupo: string[] = [];
  let corte = null as RegExp | null;
  const soltar = () => {
    const filas = grupo.map((l) => l.trim().split(corte ?? /$/));
    if (grupo.length > 1) salen.push(tabla(filas.slice(0, FILAS), filas.length));
    else salen.push(...grupo);
    grupo = [];
  };
  for (const linea of texto.split(/\r?\n/)) {
    const suyo: RegExp | null = corte?.test(linea.trim())
      ? corte
      : ([/\t+/, /;/, /\|/, / {2,}/].find((r) => r.test(linea.trim())) ?? null);
    if (suyo !== corte) soltar();
    corte = suyo;
    if (suyo) grupo.push(linea);
    else salen.push(linea);
  }
  soltar();
  return salen.join('\n');
}

const columna = (ref: string) => [...ref].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;
const atributo = (a: string, nombre: string) =>
  sinEntidades(new RegExp(`(?:^|\\s)${nombre}="([^"]*)"`).exec(a)?.[1] ?? '');
const dos = (n: number) => String(n).padStart(2, '0');

type Formato = 'fecha' | 'horas' | 'porcentaje' | '';
/** Excel guarda las fechas y los porcentajes como números sueltos; lo que son lo dice el estilo de la celda. */
function formatos(estilos: string): Formato[] {
  const suyos = new Map(
    [...trozos(estilos, 'numFmt')].map((f) => [atributo(f.atributos, 'numFmtId'), atributo(f.atributos, 'formatCode')]),
  );
  const [celdas] = [...trozos(estilos, 'cellXfs')];
  return [...trozos(celdas?.dentro ?? '', 'xf')].map(({ atributos }) => {
    const id = atributo(atributos, 'numFmtId');
    const n = Number(id);
    const codigo = suyos.get(id);
    if (codigo === undefined)
      return n === 9 || n === 10
        ? 'porcentaje'
        : n === 46
          ? 'horas'
          : (n >= 14 && n <= 22) || (n >= 27 && n <= 36) || (n >= 45 && n <= 58)
            ? 'fecha'
            : '';
    if (/\[h+\]/i.test(codigo)) return 'horas';
    const limpio = codigo.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '');
    return limpio.includes('%') ? 'porcentaje' : /[dmyhs]/i.test(limpio) && !/general/i.test(limpio) ? 'fecha' : '';
  });
}
function conFormato(valor: string, formato: Formato, desde1904: boolean): string {
  const n = Number(valor);
  if (!formato || !valor || !Number.isFinite(n)) return valor;
  if (formato === 'porcentaje') return `${String(Math.round(n * 10_000) / 100).replace('.', ',')} %`;
  const minutos = Math.round(n * 1440);
  if (formato === 'horas') return `${Math.floor(minutos / 60)}:${dos(minutos % 60)}`;
  const hora = `${dos(Math.floor((minutos % 1440) / 60))}:${dos(minutos % 60)}`;
  if (n < 1) return hora;
  const d = new Date(Date.UTC(1899, 11, 30 + (desde1904 ? 1462 : 0)) + minutos * 60_000);
  if (Number.isNaN(d.getTime())) return valor;
  const fecha = `${dos(d.getUTCDate())}/${dos(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return minutos % 1440 ? `${fecha} ${hora}` : fecha;
}

function xlsx(bytes: Uint8Array): string {
  // Algunos programas ponen un prefijo a cada etiqueta.
  const sinPrefijo = (xml: string) => xml.replace(/<(\/?)[a-z]\w*:/gi, '<$1');
  const libro = abrir(bytes, (n) => /^xl\/(workbook|sharedStrings|styles|_rels\/workbook\.xml)\.(xml|rels)$/i.test(n));
  const parte = (n: string) =>
    sinPrefijo(libro.parte(libro.nombres.find((x) => x.toLowerCase() === n.toLowerCase()) ?? ''));
  const destinos = new Map(
    [...trozos(parte('xl/_rels/workbook.xml.rels'), 'Relationship')].map(({ atributos: a }) => {
      const destino = atributo(a, 'Target');
      return [atributo(a, 'Id'), destino.startsWith('/') ? destino.slice(1) : `xl/${destino}`];
    }),
  );
  const indice = parte('xl/workbook.xml');
  // Lo que el libro esconde, quien lo adjunta puede no saber que está.
  let hojas = [...trozos(indice, 'sheet')].flatMap(({ atributos: a }) =>
    /hidden/i.test(atributo(a, 'state')) ? [] : (destinos.get(atributo(a, '\\w+:id')) ?? []),
  );
  if (!indice) {
    unzipSync(bytes, { filter: (f) => (/^xl\/worksheets\/[^/]+\.xml$/.test(f.name) && hojas.push(f.name), false) });
    hojas = hojas.sort((a, b) => numero(a) - numero(b));
  }
  const leidas = new Set(hojas.slice(0, HOJAS));
  const contenido = abrir(bytes, (n) => leidas.has(n));
  const compartidos = [...trozos(parte('xl/sharedStrings.xml'), 'si')].map((t) => textos(t.dentro, 't'));
  const estilos = formatos(parte('xl/styles.xml'));
  const desde1904 = /date1904="(1|true)"/.test(indice);
  return primeros(hojas, HOJAS, 'hojas', (hoja) => {
    const filas: string[][] = [];
    let total = 0;
    const xml = sinPrefijo(contenido.parte(hoja));
    const escondida = (a: string) => /^(1|true)$/.test(atributo(a, 'hidden'));
    const sinVer = [...trozos(xml, 'col')]
      .filter((c) => escondida(c.atributos))
      .map((c) => [Number(atributo(c.atributos, 'min')) - 1, Number(atributo(c.atributos, 'max')) - 1] as const);
    for (const f of trozos(xml, 'row')) {
      if (escondida(f.atributos)) continue;
      if (filas.length >= FILAS) {
        if (/<(v|t)[\s>]/.test(f.dentro)) total++;
        continue;
      }
      const fila: string[] = [];
      for (const { atributos: a, dentro } of trozos(f.dentro, 'c')) {
        const ref = /^([A-Z]{1,3})\d+$/.exec(atributo(a, 'r'))?.[1];
        const donde = ref ? columna(ref) : fila.length;
        const tipo = atributo(a, 't');
        const valor = textos(dentro, 'v');
        const dice =
          tipo === 's'
            ? (compartidos[Number(valor)] ?? '')
            : tipo === 'inlineStr'
              ? textos(dentro, 't')
              : tipo && tipo !== 'n'
                ? valor
                : conFormato(valor, estilos[Number(atributo(a, 's') || 0)] ?? '', desde1904);
        if (!dice || sinVer.some(([de, a]) => donde >= de && donde <= a)) continue;
        // Una de más basta para saber que la tabla sigue.
        const sitio = Math.min(donde, COLUMNAS);
        while (fila.length < sitio) fila.push('');
        fila[sitio] = dice;
      }
      if (!fila.some(Boolean)) continue;
      total++;
      filas.push(fila);
    }
    return tabla(filas, total);
  });
}

/** Lo de OpenDocument, sin comentarios ni cambios guardados: llevan el nombre de quien los hizo. */
const abierto = (bytes: Uint8Array) =>
  abrir(bytes, (n) => n === 'content.xml')
    .parte('content.xml')
    .replace(/<office:annotation[\s>][\s\S]*?<\/office:annotation>/g, '')
    .replace(/<text:tracked-changes[\s>][\s\S]*?<\/text:tracked-changes>/g, '')
    .replace(/<text:(tab|s)(\s[^>]*)?\/>/g, ' ')
    .replace(/<text:line-break\s*\/>/g, '\n')
    // Las tapadas por una combinada también ocupan su columna.
    .replaceAll('table:covered-table-cell', 'table:table-cell');
const oculto = (a: string) => /^(collapse|filter)$/.test(atributo(a, 'table:visibility'));
const filasOd = (t: string) => {
  const columnas = [...trozos(t, 'table:table-column')].flatMap(({ atributos: a }) =>
    Array<boolean>(Math.min(Number(atributo(a, 'table:number-columns-repeated') || 1), COLUMNAS + 1)).fill(oculto(a)),
  );
  return [...trozos(t, 'table:table-row')].map((f) => {
    if (oculto(f.atributos)) return [];
    const todas = [...trozos(f.dentro, 'table:table-cell')].flatMap((c) => {
      const veces = Number(atributo(c.atributos, 'table:number-columns-repeated') || 1);
      const dice = [...trozos(c.dentro, 'text:p')].map((p) => sinEntidades(p.dentro.replace(/<[^>]*>/g, ''))).join(' ');
      return Array<string>(Math.min(veces, COLUMNAS + 1)).fill(dice);
    });
    const fila = todas.map((c, i) => (columnas[i] ? '' : c));
    while (fila.length && !fila.at(-1)) fila.pop();
    return fila;
  });
};
const ods = (bytes: Uint8Array) => {
  const xml = abierto(bytes);
  const escondidas = new Set(
    [...trozos(xml, 'style:style')]
      .filter((e) => /table:display="false"/.test(e.dentro))
      .map((e) => atributo(e.atributos, 'style:name')),
  );
  const hojas = [...trozos(xml, 'table:table')].filter(
    (t) => !escondidas.has(atributo(t.atributos, 'table:style-name')),
  );
  return primeros(hojas, HOJAS, 'hojas', (t) => {
    const llenas = filasOd(t.dentro).filter((f) => f.length);
    return tabla(llenas.slice(0, FILAS), llenas.length);
  });
};
const odt = (bytes: Uint8Array) =>
  conTablas(abierto(bytes), 'table:table', 'table:table', filasOd, (t) => `<text:p>${t}</text:p>`)
    .split(/<\/text:[ph]>/)
    .map((p) => sinEntidades(p.replace(/<[^>]*>/g, '')))
    .join('\n');

const docx = (bytes: Uint8Array) => {
  const xml = abrir(bytes, (n) => n === 'word/document.xml')
    .parte('word/document.xml')
    .replace(/<w:r(?:\s[^>]*)?>[\s\S]*?<\/w:r>/g, (r) => (/<w:vanish(\s*\/>|\s+w:val="(1|true)")/.test(r) ? '' : r))
    .replace(/<w:tab\s*\/>/g, '<w:t> </w:t>')
    .replace(/<w:(br|cr)[\s/>]/g, '<w:t>\n</w:t>$&');
  const filas = (t: string) =>
    [...trozos(t, 'w:tr')].map((f) =>
      [...trozos(f.dentro, 'w:tc')].flatMap((c) => {
        const ocupa = Number(/<w:gridSpan w:val="(\d+)"/.exec(c.dentro)?.[1] ?? 1);
        return [parrafos(c.dentro, '</w:p>', 'w:t'), ...Array<string>(Math.min(ocupa, COLUMNAS) - 1).fill('')];
      }),
    );
  return parrafos(
    conTablas(xml, 'w:tbl', 'w:tbl', filas, (t) => `<w:p><w:t>${t}</w:t></w:p>`),
    '</w:p>',
    'w:t',
  );
};

function pptx(bytes: Uint8Array): string {
  const { nombres, parte } = abrir(bytes, (n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
  const filas = (t: string) =>
    [...trozos(t, 'a:tr')].map((f) => [...trozos(f.dentro, 'a:tc')].map((c) => parrafos(c.dentro, '</a:p>', 'a:t')));
  return primeros(
    nombres.filter((n) => !/<p:sld\s[^>]*\bshow="(0|false)"/.test(parte(n))).sort((a, b) => numero(a) - numero(b)),
    DIAPOSITIVAS,
    'diapositivas',
    (d) =>
      parrafos(
        conTablas(
          parte(d).replace(/<a:br[\s/>]/g, '<a:t>\n</a:t>$&'),
          'a:tbl',
          'a:tbl',
          filas,
          (t) => `<a:p><a:t>${t}</a:t></a:p>`,
        ),
        '</a:p>',
        'a:t',
      ),
  );
}

async function pdf(bytes: Uint8Array): Promise<string> {
  const { getDocumentProxy } = await import('unpdf');
  const doc = await getDocumentProxy(bytes);
  const paginas: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, PAGINAS); n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    paginas.push(items.map((x) => ('str' in x ? x.str + (x.hasEOL ? '\n' : '') : '')).join(''));
  }
  const conTexto = paginas.filter((p) => p.trim());
  if (conTexto.length && doc.numPages > PAGINAS) {
    cortado = true;
    conTexto.push(`(y ${doc.numPages - PAGINAS} páginas más)`);
  }
  return conTexto.join('\n\n');
}

function llanos(bytes: Uint8Array): string {
  const [a, b] = bytes;
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  // No es texto, o es de un tipo que saldría letra a letra y sin poder tapar nada.
  if (bytes.includes(0)) throw new Error('No es texto');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // Excel en Windows guarda así los CSV.
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

const LEER: Record<string, (b: Uint8Array) => string | Promise<string>> = {
  txt: (b) => conTablasDeTexto(llanos(b)),
  csv: (b) => csv(llanos(b)),
  pdf,
  docx,
  odt,
  xlsx,
  ods,
  pptx,
};

async function contestar({ tipo, bytes, tope }: { tipo: string; bytes: Uint8Array; tope: number }): Promise<void> {
  try {
    // Si el servidor se queda sin memoria, que caiga este proceso y no el servicio.
    writeFileSync('/proc/self/oom_score_adj', '1000');
  } catch {
    // Solo existe en Linux.
  }
  const texto = (await LEER[tipo]!(bytes))
    .replace(/\r/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
  process.send!({ texto: texto.slice(0, tope), cortado: cortado || texto.length > tope });
}
// Si falla, el proceso acaba sin contestar y el servicio lo cuenta como que no se puede leer.
process.once('message', (m) => void contestar(m as Parameters<typeof contestar>[0]));
