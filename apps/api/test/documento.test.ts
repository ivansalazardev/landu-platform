import assert from 'node:assert/strict';
import test from 'node:test';
import { MAXIMO_DOCUMENTO } from '@landu/contracts';
import { leerDocumento } from '../src/asistente/documento';
import { conSitio } from '../src/asistente/documento';
import { docx, ods, odt, pdf, pptx, xlsx, zip } from './documentos-prueba';

const texto = async (nombre: string, b: Uint8Array) => (await leerDocumento(nombre, b)).texto;

test('saca el texto de cada tipo de documento', async () => {
  assert.equal(
    await texto('a.docx', docx('Contamos cajas &amp; palés', 'Fallan 3 de cada 100')),
    'Contamos cajas & palés\nFallan 3 de cada 100',
  );
  assert.equal(await texto('a.odt', odt('Uno', 'Dos')), 'Uno\nDos');
  assert.equal(await texto('a.pptx', pptx('Primera', 'Segunda')), 'Primera\n\nSegunda');
  assert.equal(await texto('a.pdf', pdf('Se cuentan a mano')), 'Se cuentan a mano');
  assert.equal(await texto('a.txt', Buffer.from('Línea', 'latin1')), 'Línea');
});

test('de las tablas, solo el principio y sin datos de personas', async () => {
  const filas = [
    ['Fecha', 'Cliente', '', 'Cajas'],
    ...Array.from({ length: 40 }, (_, i) => ['Lunes', `Persona ${i}`, '', String(i)]),
  ];
  for (const [nombre, b] of [
    ['a.xlsx', xlsx(filas)],
    ['a.ods', ods(filas)],
    ['a.csv', Buffer.from(filas.map((f) => f.map((c) => `"${c}"`).join(';')).join('\r\n'))],
  ] as const) {
    const t = await texto(nombre, b);
    assert.match(t, /^Fecha \| Cliente \| \| Cajas\nLunes \| \[dato personal\] \| \| 0\n/, nombre);
    assert.match(t, /\(y 11 filas más\)$/, nombre);
    assert.doesNotMatch(t, /Persona/, nombre);
  }
  // El nombre de un producto no es de nadie.
  assert.match(await texto('b.csv', Buffer.from('Nombre del producto;Precio\nTornillo;3')), /Tornillo \| 3/);
});

test('un documento largo se corta, y lo que no se puede leer lo dice', async () => {
  const largo = await leerDocumento('a.txt', Buffer.from('ab '.repeat(MAXIMO_DOCUMENTO)));
  assert.equal(largo.texto.length, MAXIMO_DOCUMENTO);
  assert.equal(largo.cortado, true);
  await assert.rejects(texto('a.pdf', pdf('')), /escaneado/);
  await assert.rejects(texto('a.pdf', Buffer.from('no es un pdf')), /No hemos podido leerlo/);
  await assert.rejects(texto('a.docx', Buffer.from('no es un zip')), /No hemos podido leerlo/);
});

test('tapa a las personas aunque la tabla no empiece por sus títulos', async () => {
  const casos: [string, Uint8Array][] = [
    [
      'a.xlsx',
      xlsx([
        ['Listado de pedidos', 'Mayo'],
        ['Cliente', 'Cajas'],
        ['Pepa Inventada', 12],
      ]),
    ],
    ['a.csv', Buffer.from('Cliente\nPepa Inventada\nLuis Inventado')],
    ['b.csv', Buffer.from('Listado de mayo\nRazón social;Técnico;Cajas\nPepa SL;Luis Inventado;3')],
    ['c.csv', Buffer.from('Quién;Cajas\nPepa Inventada, S.L.;3')],
    ['d.csv', Buffer.from('\ufeffCliente;Cajas\nPepa Inventada;3', 'utf16le')],
  ];
  for (const [nombre, b] of casos) {
    const t = await texto(nombre, b);
    assert.match(t, /\[dato personal\]/, nombre);
    assert.doesNotMatch(t, /Pepa|Luis/, nombre);
  }
  await assert.rejects(texto('e.csv', Buffer.from('Cliente;Cajas\nPepa;3', 'utf16le')), /No hemos podido leerlo/);

  // Un rótulo que habla de clientes no tapa la columna que tiene debajo.
  assert.match(await texto('f.csv', Buffer.from('Pedidos de clientes\nZona;Cajas\nNorte;3')), /Norte \| 3/);
});

test('las celdas combinadas y las tablas de dentro de un documento conservan sus columnas', async () => {
  const celda = (t: string) => `<table:table-cell><text:p>${t}</text:p></table:table-cell>`;
  const fila = (...c: string[]) => `<table:table-row>${c.join('')}</table:table-row>`;
  const tablaOd = `<table:table table:name="H">${fila(celda('Zona'), celda('Cliente'), celda('Cajas'))}${fila(
    celda('Norte'),
    celda('Pepa Inventada'),
    celda('4'),
  )}${fila('<table:covered-table-cell/>', celda('Luis Inventado'), celda('5'))}</table:table>`;
  const nota = '<office:annotation><dc:creator>Pepa Inventada</dc:creator><text:p>Ojo</text:p></office:annotation>';
  assert.equal(
    await texto('a.ods', zip({ 'content.xml': tablaOd })),
    'Zona | Cliente | Cajas\nNorte | [dato personal] | 4\n | [dato personal] | 5',
  );
  assert.equal(
    await texto(
      'a.odt',
      zip({ 'content.xml': `<text:p>Antes${nota}<text:tab/>y</text:p>${tablaOd}<text:p>Después</text:p>` }),
    ),
    'Antes y\nZona | Cliente | Cajas\nNorte | [dato personal] | 4\n | [dato personal] | 5\nDespués',
  );

  const tc = (t: string, mas = '') => `<w:tc><w:tcPr>${mas}</w:tcPr><w:p><w:r><w:t>${t}</w:t></w:r></w:p></w:tc>`;
  const dentro = `<w:tbl><w:tr>${tc('Técnico')}</w:tr><w:tr>${tc('Luis Inventado')}</w:tr></w:tbl>`;
  const doc = `<w:body><w:p><w:r><w:t>Uno</w:t><w:br/><w:t>Dos</w:t><w:tab/><w:t>Tres</w:t></w:r></w:p><w:tbl><w:tblPr/><w:tr>${tc('Zona')}${tc('Fecha')}${tc('Cliente')}</w:tr><w:tr>${tc('Norte', '<w:gridSpan w:val="2"/>')}${tc('Pepa &amp; Inventada')}</w:tr></w:tbl><w:p><w:t>&lt;Fin&gt;</w:t></w:p>${dentro}</w:body>`;
  assert.equal(
    await texto('a.docx', zip({ 'word/document.xml': doc })),
    'Uno\nDos Tres\nZona | Fecha | Cliente\nNorte | | [dato personal]\n<Fin>\nTécnico\n[dato personal]',
  );

  const at = (t: string) => `<a:tc><a:txBody><a:p><a:r><a:t>${t}</a:t></a:r></a:p></a:txBody></a:tc>`;
  const diapositiva = `<a:p><a:r><a:t>Uno</a:t></a:r><a:br/><a:r><a:t>Dos</a:t></a:r></a:p><a:tbl><a:tr h="1">${at('Cliente')}${at('Cajas')}</a:tr><a:tr h="1">${at('Pepa')}${at('3')}</a:tr></a:tbl>`;
  assert.equal(
    await texto('a.pptx', zip({ 'ppt/slides/slide1.xml': diapositiva })),
    'Uno\nDos\nCliente | Cajas\n[dato personal] | 3',
  );
});

test('un Excel con prefijos, fechas, porcentajes y hojas escondidas', async () => {
  const hoja = (...filas: string[]) =>
    `<x:worksheet><x:sheetData>${filas.map((f) => `<x:row>${f}</x:row>`).join('')}</x:sheetData></x:worksheet>`;
  const t = (v: string) => `<x:c t="str"><x:v>${v}</x:v></x:c>`;
  const n = (v: number, s: number) => `<x:c s="${s}"><x:v>${v}</x:v></x:c>`;
  const libro = (hojas: [string, string, string][]) => ({
    'xl/workbook.xml': `<x:workbook><x:sheets>${hojas.map(([id, , mas]) => `<x:sheet name="${id}" r:id="${id}" ${mas}/>`).join('')}</x:sheets></x:workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships>${hojas.map(([id]) => `<Relationship Id="${id}" Target="worksheets/${id}.xml"/>`).join('')}</Relationships>`,
    'xl/styles.xml':
      '<x:styleSheet><x:numFmts><x:numFmt numFmtId="170" formatCode="[$-C0A]d&quot; de &quot;mmm;@"/></x:numFmts><x:cellStyleXfs><x:xf numFmtId="9"/></x:cellStyleXfs><x:cellXfs><x:xf numFmtId="0"/><x:xf numFmtId="14"/><x:xf numFmtId="10"/><x:xf numFmtId="170"/><x:xf numFmtId="46"/><x:xf numFmtId="20"/></x:cellXfs></x:styleSheet>',
    ...Object.fromEntries(hojas.map(([id, xml]) => [`xl/worksheets/${id}.xml`, xml])),
  });
  const datos = hoja(
    t('Fecha') + t('Fallos') + t('Otra') + t('Horas') + t('A las') + t('Cajas'),
    n(45992, 1) + n(0.03, 2) + n(45992.5, 3) + n(1.25, 4) + n(0.75, 5) + n(40, 0),
  );
  assert.equal(
    await texto(
      'a.xlsx',
      zip(
        libro([
          ['datos', datos, ''],
          ['otra', hoja(t('Oculto')), 'state="hidden"'],
        ]),
      ),
    ),
    'Fecha | Fallos | Otra | Horas | A las | Cajas\n01/12/2025 | 3 % | 01/12/2025 12:00 | 30:00 | 18:00 | 40',
  );
  const doce = await leerDocumento(
    'a.xlsx',
    zip(libro(Array.from({ length: 12 }, (_, i) => [`m${i + 1}`, hoja(t(`Mes ${i + 1}`)), '']))),
  );
  assert.equal(doce.cortado, true);
  assert.match(doce.texto, /Mes 6\n\n\(y 6 hojas más\)$/);
});

test('los que no caben esperan, y una empresa no ocupa el sitio de las demás', async () => {
  const seis = await Promise.all(Array.from({ length: 6 }, (_, i) => texto('a.txt', Buffer.from(`n${i}`))));
  assert.deepEqual(seis, ['n0', 'n1', 'n2', 'n3', 'n4', 'n5']);
  await assert.rejects(leerDocumento('a.txt', Buffer.from('tarde'), 0.001), /No hemos podido/);

  let soltar = () => {};
  const espera = new Promise<void>((r) => (soltar = r));
  const dos = [conSitio('una', () => espera), conSitio('una', () => espera)];
  await assert.rejects(
    conSitio('una', async () => 'no'),
    /otros archivos/,
  );
  assert.equal(await conSitio('otra', async () => 'sí'), 'sí');
  soltar();
  await Promise.all(dos);
  assert.equal(await conSitio('una', async () => 'sí'), 'sí');
});
