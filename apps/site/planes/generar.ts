/**
 * Crea los planes en PDF que se envían por correo: `pnpm --filter @landu/site planes`.
 * Salen de `src/lib/soluciones.ts` y `detalle.ts`. Hay que volver a crearlos si cambia alguno de los dos.
 */
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { calcularCosteAnual } from '@landu/core';
import { euros } from '../src/lib/formato';
import { PROBLEMAS } from '../src/lib/problemas';
import { coste, JORNADA, semanas, SOLUCIONES, type Solucion } from '../src/lib/soluciones';
import { DETALLES } from './detalle';

const SALIDA = path.join(__dirname, '../public/planes');
const e = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const lista = (l: string[], clase = '') => `<ul class="${clase}">${l.map((t) => `<li>${e(t)}</li>`).join('')}</ul>`;
const letra = (familia: string, peso: number) => {
  const f = require.resolve(
    `@fontsource/${familia.toLowerCase()}/files/${familia.toLowerCase()}-latin-${peso}-normal.woff2`,
  );
  return `@font-face{font-family:${familia};font-weight:${peso};src:url(data:font/woff2;base64,${readFileSync(f, 'base64')})}`;
};
const plural = (n: number) => (n === 1 ? '1 semana' : `${n} semanas`);

const ESTILO = `
${[letra('Inter', 400), letra('Inter', 600), letra('Outfit', 600)].join('\n')}
@page{size:A4;margin:20mm 18mm 20mm}
@page :first{margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font:400 10.5pt/1.5 Inter;color:#111315;-webkit-print-color-adjust:exact}
h1,h2,.cifra b{font-family:Outfit;font-weight:600;line-height:1.15;letter-spacing:-.01em}
h2{font-size:19pt;margin:0 0 4mm;break-after:avoid}
h3{font-size:11.5pt;line-height:1.35;break-after:avoid}
p{max-width:165mm}
section{margin-bottom:11mm}
.gris{color:#4a525a}
.peq{font-size:9pt}
.portada{height:297mm;padding:22mm 18mm;background:#06181c;color:#fff;display:flex;flex-direction:column;break-after:page}
.marca{font:600 20pt/1 Outfit}
.portada h1{font-size:36pt;margin:auto 0 7mm;max-width:160mm}
.portada .que{font-size:14pt;color:#6fe3c4;max-width:140mm}
.cifras{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;margin:16mm 0;padding-top:6mm;border-top:1px solid #35525a}
.cifra{font-size:9.5pt;color:#c3d2d4}
.cifra b{display:block;margin-top:1mm;font-size:16pt;color:#fff}
.portada .peq{color:#c3d2d4;max-width:150mm}
ul{list-style:none}
li{position:relative;padding-left:6mm;margin-top:2mm;break-inside:avoid}
li::before{content:'';position:absolute;left:0;top:2mm;width:2.6mm;height:2.6mm;border-radius:50%;background:#1fa383}
.casillas li::before{border-radius:.6mm;background:none;border:.35mm solid #0e4d58;width:3mm;height:3mm;top:1.3mm}
.clave{padding:5mm 6mm;background:#e3f6f0;border-radius:2mm;break-inside:avoid}
.clave h3{margin-bottom:1mm}
table{width:100%;border-collapse:collapse;margin-top:4mm}
th,td{text-align:left;vertical-align:top;padding:2.4mm 4mm 2.4mm 0;border-bottom:1px solid #dcd8cf}
th{font-weight:600}
thead th{font-size:9pt;color:#4a525a;font-weight:400}
tr{break-inside:avoid}
td.n,th.n{text-align:right;padding-right:0;white-space:nowrap}
.tiempo{display:flex;gap:1mm;margin:2mm 0 7mm}
.tiempo span{padding:2mm 2.5mm;border-radius:1mm;background:#0e4d58;color:#fff;font-size:8.5pt;line-height:1.3}
.tiempo span:nth-child(even){background:#146c56}
.fase{display:grid;grid-template-columns:32mm 1fr;gap:0 6mm;padding:4mm 0;border-top:1px solid #dcd8cf;break-inside:avoid}
.fase>b{color:#0e4d58}
.fase p+p{margin-top:1.5mm}
.dos{display:grid;grid-template-columns:1fr 1fr;gap:10mm}
.par{padding:3.5mm 0;border-top:1px solid #dcd8cf;break-inside:avoid}
a{color:#0e4d58;font-weight:600}
`;

/** Común a todos: lo que protege en cualquier proyecto. */
const CONTRATO: [string, string][] = [
  ['Entregas y pagos', 'Cada pago va ligado a una entrega que tú das por buena. Nada de pagar por calendario.'],
  ['Qué significa «funciona»', 'Los objetivos de este plan, con número y fecha, dentro del contrato.'],
  ['Retrasos', 'Qué pasa si una entrega se retrasa y quién paga qué.'],
  ['Datos personales', 'Un acuerdo de tratamiento de datos, con dónde se guardan y qué otros servicios los ven.'],
  ['Salida', 'De quién es lo construido y cómo te llevas los datos si cambias de proveedor.'],
  ['Después', 'Quién responde cuando falla, en cuánto tiempo y por qué cuota.'],
];

function pagina(s: Solucion): string {
  const d = DETALLES[s.ruta];
  const n = semanas(s);
  const [desde, hasta] = coste(s);
  const { campos, calculo } = PROBLEMAS[s.tipo];
  const parte = (importe: number, f: number) => Math.round((importe * f) / n / 100) * 100;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${e(s.reto)} · Plan de proyecto de Landu</title><style>${ESTILO}</style></head><body>
<div class="portada"><p class="marca">Landu</p><h1>${e(s.reto)}</h1><p class="que">${e(s.solucion)}</p>
<div class="cifras"><p class="cifra">Plazo<b>Unas ${n} semanas</b></p><p class="cifra">Coste del proyecto<b>${euros(desde)} a ${euros(hasta)}</b></p><p class="cifra">Fases<b>${s.fases.length}, con entrega</b></p></div>
<p class="peq">Plan de proyecto orientativo para empresas de 30 a 150 personas. Lo ha preparado Landu a partir de cómo se hace este tipo de proyecto. No describe el trabajo hecho para un cliente. Enero de 2027.</p></div>

<section><h2>En una página</h2><p>${e(s.respuesta)}</p></section>
<section class="dos"><div><h3>Te pasa si…</h3>${lista(s.senales)}</div><div><h3>Al terminar tendrás</h3>${lista(s.recibes)}</div></section>
<section class="clave"><h3>Antes de empezar: quizá no te haga falta</h3><p>${e(d.antes)}</p></section>

<section><h2>Cuánto cuesta no resolverlo</h2><p>Con las cifras de la tabla, <b>${euros(calcularCosteAnual(s.tipo, s.cifras)!)} al año</b>. Son un supuesto: cámbialas por las tuyas.</p>
<table><thead><tr><th>Dato</th><th class="n">Supuesto</th><th class="n">El vuestro</th></tr></thead><tbody>${campos
    .map(
      (c) =>
        `<tr><td>${e(c.etiqueta)}</td><td class="n">${s.cifras[c.clave]} ${e(c.unidad)}</td><td class="n gris">…………</td></tr>`,
    )
    .join('')}</tbody></table><p class="peq gris" style="margin-top:3mm">Cálculo: ${e(calculo)}.</p>
${s.fuente ? `<p style="margin-top:5mm">${e(s.fuente.texto)} <a href="${e(s.fuente.enlace)}">${e(s.fuente.de)}</a>. <span class="peq gris">Comprobado el 2 de enero de 2027.</span></p>` : ''}</section>

<section><h2>Qué preparar antes de pedir precio</h2><p>Con esto, los proveedores pueden daros un precio que se sostenga.</p>${lista(d.preparar, 'casillas')}</section>

<section><h2>El proyecto, fase a fase</h2><div class="tiempo">${s.fases.map(([que, , f]) => `<span style="flex:${f}">${e(que)}<br>${plural(f)}</span>`).join('')}</div>
${s.fases
  .map(
    ([que, como, f], i) =>
      `<div class="fase"><b>Fase ${i + 1}<br>${plural(f)}</b><div><h3>${e(que)}</h3><p>${e(como)}</p><p><b>Tu parte:</b> ${e(d.tuParte[i]!)}</p><p><b>Se cierra con:</b> ${e(d.entregas[i]!)}</p></div></div>`,
  )
  .join('')}</section>

<section><h2>Coste y pagos</h2><p>De ${s.jornadas[0]} a ${s.jornadas[1]} jornadas de un equipo especializado, a entre ${JORNADA[0]} y ${JORNADA[1]} € cada una. Es una estimación de Landu, sin IVA. El precio real lo da cada proveedor.</p>
<table><thead><tr><th>Se paga al aceptar</th><th class="n">Desde</th><th class="n">Hasta</th></tr></thead><tbody>${s.fases
    .map(
      ([que, , f]) =>
        `<tr><td>${e(que)}</td><td class="n">${euros(parte(desde, f))}</td><td class="n">${euros(parte(hasta, f))}</td></tr>`,
    )
    .join(
      '',
    )}</tbody></table><p class="peq gris" style="margin-top:3mm">Repartido según las semanas de cada fase y redondeado, por eso la suma puede variar un poco. Pregunta aparte por las cuotas de mantenimiento, de servicios de otros y de equipos. Y mira las ayudas públicas antes de firmar: algunas se pierden si el contrato es anterior a la solicitud.</p></section>

<section><h2>Quién hace falta</h2><table><tbody>${s.equipo.map(([p, a]) => `<tr><th>${e(p)}</th><td>${e(a)}</td></tr>`).join('')}</tbody></table></section>

<section><h2>Qué puede salir mal</h2>${d.riesgos.map(([q, h]) => `<div class="par"><h3>${e(q)}</h3><p>${e(h)}</p></div>`).join('')}</section>

<section><h2>Cómo sabrás que funciona</h2><p>Mide la situación de partida antes de empezar. Estos son objetivos para pactar, no resultados garantizados.</p>${lista(s.medir, 'casillas')}</section>

<section><h2>Qué preguntar al proveedor</h2>${s.preguntas.map((p, i) => `<div class="par"><h3>${e(p)}</h3><p><span class="gris">Una buena respuesta:</span> ${e(d.respuestas[i]!)}</p></div>`).join('')}</section>

<section><h2>Qué dejar por escrito</h2><table><tbody>${CONTRATO.map(([q, t]) => `<tr><th style="width:42mm">${e(q)}</th><td>${e(t)}</td></tr>`).join('')}</tbody></table></section>

<section class="clave"><h3>Cómo puede ayudarte Landu</h3><p>Cuéntanos tu caso en <a href="https://landu.ai/#tu-reto">landu.ai</a>. Una persona lo revisa y te devuelve en 3 días laborables lo que te cuesta y qué pedir. Si quieres seguir, te presentamos a dos o tres proveedores y te acompañamos durante el proyecto. Landu no te cobra: cobra una comisión al proveedor cuando hay contrato.</p></section>
</body></html>`;
}

async function main() {
  await mkdir(SALIDA, { recursive: true });
  const navegador = await chromium.launch();
  const page = await navegador.newPage();
  for (const s of SOLUCIONES) {
    await page.setContent(pagina(s), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.pdf({
      path: path.join(SALIDA, `${s.ruta}.pdf`),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;padding:0 18mm;font:8px Arial;color:#4a525a;display:flex;justify-content:space-between"><span>Landu · Plan orientativo</span><span class="pageNumber"></span></div>',
    });
  }
  await navegador.close();
}
void main();
