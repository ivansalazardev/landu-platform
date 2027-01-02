import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { strToU8, zipSync } from 'fflate';
import type { Fuente } from '../src/licitaciones/fuente';

/** Una fuente oficial inventada, con la misma forma que la de verdad. */
export interface Anuncio {
  numero: number;
  titulo: string;
  actualizado: Date;
  cierra: Date;
  estado?: string;
  procedimiento?: string;
  cpv?: string[];
  tipo?: string;
  importe?: number;
  region?: string;
  organismo?: string;
  extra?: string;
}
export const idDe = (numero: number) => `https://fuente.example/sindicacion/pruebas/${numero}`;

const entrada = (a: Anuncio) => `<entry>
  <id>${idDe(a.numero)}</id>
  <link href="https://fuente.example/ver?a=1&amp;id=${a.numero}"/>
  <title>${a.titulo}</title>
  <updated>${a.actualizado.toISOString()}</updated>
  <cac-place-ext:ContractFolderStatus>
    <cbc:ContractFolderID>EXP/${a.numero}</cbc:ContractFolderID>
    <cbc-place-ext:ContractFolderStatusCode listURI="x">${a.estado ?? 'PUB'}</cbc-place-ext:ContractFolderStatusCode>
    <cac-place-ext:LocatedContractingParty><cac:Party>
      <cac:PartyName><cbc:Name>${a.organismo ?? 'Ayuntamiento Inventado'}</cbc:Name></cac:PartyName>
      <cac:Contact><cbc:Name>Persona Inventada</cbc:Name><cbc:ElectronicMail>persona@example.com</cbc:ElectronicMail></cac:Contact>
    </cac:Party></cac-place-ext:LocatedContractingParty>
    <cac:ProcurementProject>
      <cbc:Name>${a.titulo}</cbc:Name>
      <cbc:TypeCode>${a.tipo ?? '2'}</cbc:TypeCode>
      <cac:BudgetAmount>
        <cbc:EstimatedOverallContractAmount currencyID="EUR">${(a.importe ?? 90000) * 2}</cbc:EstimatedOverallContractAmount>
        <cbc:TaxExclusiveAmount currencyID="EUR">${a.importe ?? 90000}</cbc:TaxExclusiveAmount>
      </cac:BudgetAmount>
      ${(a.cpv ?? ['72000000']).map((c) => `<cac:RequiredCommodityClassification><cbc:ItemClassificationCode listURI="x">${c}</cbc:ItemClassificationCode></cac:RequiredCommodityClassification>`).join('')}
      <cac:RealizedLocation><cbc:CountrySubentityCode>${a.region ?? 'ES300'}</cbc:CountrySubentityCode></cac:RealizedLocation>
      <cac:PlannedPeriod><cbc:DurationMeasure unitCode="MON">12</cbc:DurationMeasure></cac:PlannedPeriod>
    </cac:ProcurementProject>
    <cac:TenderingTerms>${a.extra ?? ''}</cac:TenderingTerms>
    <cac:TenderingProcess>
      <cbc:ProcedureCode>${a.procedimiento ?? '1'}</cbc:ProcedureCode>
      <cac:TenderSubmissionDeadlinePeriod>
        <cbc:EndDate>${a.cierra.toISOString().slice(0, 10)}</cbc:EndDate><cbc:EndTime>14:00:00</cbc:EndTime>
      </cac:TenderSubmissionDeadlinePeriod>
    </cac:TenderingProcess>
  </cac-place-ext:ContractFolderStatus>
</entry>`;

export const pagina = (
  anuncios: Anuncio[],
  { siguiente, bajas = [], at }: { siguiente?: string; bajas?: { numero: number; at: Date }[]; at?: Date } = {},
) => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:cbc="a" xmlns:cac="b" xmlns:cac-place-ext="c" xmlns:cbc-place-ext="d" xmlns:at="e">
${siguiente ? `<link href="${siguiente}" rel="next"/>` : ''}
${at ? `<updated>${at.toISOString()}</updated>` : ''}
${bajas.map((b) => `<at:deleted-entry ref="${idDe(b.numero)}" when="${b.at.toISOString()}"><at:comment type="CERRADA"/></at:deleted-entry>`).join('')}
${anuncios.map(entrada).join('\n')}
</feed>`;

export const rutaPagina = (f: Fuente, nombre = f.fichero as string) => `/${f.carpeta}/${nombre}.atom`;
export const rutaMes = (f: Fuente, mes: string) => `/${f.carpeta}/${f.fichero}_${mes}.zip`;
export const comprimir = (...paginas: string[]) =>
  Buffer.from(zipSync(Object.fromEntries(paginas.map((p, i) => [`${i}.atom`, strToU8(p)]))));

/** Sirve lo que haya en `ficheros`, que puede cambiar entre peticiones, y apunta lo que se pide. */
export async function abrirFuente(ficheros: Map<string, string | Buffer>, puerto = 0) {
  const pedidas: string[] = [];
  const servidor = http.createServer((req, res) => {
    pedidas.push(req.url!);
    const f = ficheros.get(req.url!);
    const tipo = String(f).startsWith('<html') ? { 'content-type': 'text/html; charset=UTF-8' } : {};
    res.writeHead(f ? 200 : 404, tipo).end(f);
  });
  await new Promise<void>((r) => servidor.listen(puerto, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
    pedidas,
    cerrar: () => servidor.close(),
  };
}
