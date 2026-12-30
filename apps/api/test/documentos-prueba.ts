import { strToU8, zipSync } from 'fflate';

export const zip = (partes: Record<string, string>) =>
  Buffer.from(zipSync(Object.fromEntries(Object.entries(partes).map(([n, t]) => [n, strToU8(t)]))));
const parrafo = (t: string) => `<w:p><w:pPr/><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;

export const docx = (...parrafos: string[]) =>
  zip({ 'word/document.xml': `<w:document><w:body>${parrafos.map(parrafo).join('')}</w:body></w:document>` });
export const odt = (...parrafos: string[]) =>
  zip({
    'content.xml': `<office:text>${parrafos.map((p) => `<text:p text:style-name="P1">${p}</text:p>`).join('')}</office:text>`,
  });
export const pptx = (...diapositivas: string[]) =>
  zip(
    Object.fromEntries(
      diapositivas.map((t, i) => [
        `ppt/slides/slide${i + 1}.xml`,
        `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`,
      ]),
    ),
  );
/** Los textos, compartidos, como los guarda Excel; los números, en su celda. */
export function xlsx(filas: (string | number)[][]) {
  const textos: string[] = [];
  const celda = (v: string | number, f: number, c: number) => {
    const r = `r="${String.fromCharCode(65 + c)}${f + 1}"`;
    return typeof v === 'number' ? `<c ${r}><v>${v}</v></c>` : `<c ${r} t="s"><v>${textos.push(v) - 1}</v></c>`;
  };
  const hoja = filas.map(
    (f, i) => `<row r="${i + 1}">${f.map((v, c) => (v === '' ? '' : celda(v, i, c))).join('')}</row>`,
  );
  return zip({
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${hoja.join('')}</sheetData></worksheet>`,
    'xl/sharedStrings.xml': `<sst>${textos.map((t) => `<si><t>${t}</t></si>`).join('')}</sst>`,
  });
}
export const ods = (filas: string[][]) =>
  zip({
    'content.xml': `<table:table table:name="H">${filas
      .map(
        (f) =>
          `<table:table-row>${f.map((c) => (c ? `<table:table-cell><text:p>${c}</text:p></table:table-cell>` : '<table:table-cell/>')).join('')}</table:table-row>`,
      )
      .join('')}</table:table>`,
  });
/** Una página con una línea, o sin nada, como la de un escáner. */
export function pdf(texto: string) {
  const dibujo = texto ? `BT /F1 12 Tf 72 720 Td (${texto}) Tj ET` : '';
  const objetos = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${dibujo.length}>>stream\n${dibujo}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let sale = '%PDF-1.4\n';
  const donde = objetos.map((o, i) => {
    const aqui = sale.length;
    sale += `${i + 1} 0 obj${o}endobj\n`;
    return aqui;
  });
  const tabla = sale.length;
  sale += `xref\n0 6\n0000000000 65535 f \n${donde.map((d) => `${String(d).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${sale}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${tabla}\n%%EOF`);
}
