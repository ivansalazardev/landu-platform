/** Lo que dice un correo. Sale en texto y con el diseño de Landu, y los dos dicen lo mismo. */
export interface Carta {
  /** Nombre de pila. Sin él, el saludo es «Hola:». Con `null`, no hay saludo. */
  nombre?: string | null;
  /** El mismo que el asunto: dentro del correo se ve de un vistazo qué ha pasado. */
  titulo: string;
  parrafos: string[];
  /** Tabla de datos: etiqueta y valor. */
  datos?: [string, string][];
  /** Dirección completa. */
  boton?: { texto: string; url: string };
  /** Después del botón. */
  cierre?: string[];
  /** Dónde dejar de recibir correos como este. */
  elegir?: string;
}

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\r?\n/g, '<br>');

/** Solo si parece un nombre. */
export const nombreDePila = (nombre: string): string | undefined =>
  /^\p{L}[\p{L}\p{M}'’-]{1,24}$/u.exec(nombre.trim().split(/\s+/)[0] ?? '')?.[0];

const LETRA = "font-family:Outfit,Inter,'Segoe UI',Helvetica,Arial,sans-serif";

/** Con tablas y estilos en cada etiqueta: es lo que entienden Outlook y los demás programas de correo. */
export function componer(c: Carta, web: string): { texto: string; html: string } {
  const saludo = c.nombre === null ? '' : c.nombre ? `Hola, ${c.nombre}:` : 'Hola:';
  const antes = [saludo, ...c.parrafos].filter(Boolean);
  const cierre = c.cierre ?? [];
  const texto = [
    ...antes,
    (c.datos ?? []).map(([k, v]) => `${k}: ${v}`).join('\n'),
    c.boton ? `${c.boton.texto}:\n${c.boton.url}` : '',
    ...cierre,
    c.elegir ? `Elegir qué correos recibo:\n${c.elegir}` : '',
    `Landu\n${web}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const parrafo = (t: string) => `<p style="margin:0 0 16px">${escapar(t)}</p>`;
  const datos = (c.datos ?? [])
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #dcd8cf;color:#4a525a;vertical-align:top;width:38%">${escapar(k)}</td>` +
        `<td style="padding:8px 0;border-top:1px solid #dcd8cf;vertical-align:top">${escapar(v)}</td></tr>`,
    )
    .join('');
  const boton = c.boton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 16px"><tr>` +
      `<td bgcolor="#0e4d58" style="border-radius:10px"><a href="${escapar(c.boton.url)}" style="display:inline-block;padding:14px 24px;${LETRA};font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${escapar(c.boton.texto)}</a></td>` +
      `</tr></table>` +
      `<p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#4a525a">Si el botón no se abre, copia esta dirección:<br><span style="word-break:break-all">${escapar(c.boton.url)}</span></p>`
    : '';
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapar(c.titulo)}</title>
</head>
<body style="margin:0;padding:0;background:#faf9f7">
<div style="display:none;max-height:0;overflow:hidden">${escapar(c.parrafos[0] ?? '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#faf9f7"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 0 20px"><a href="${escapar(web)}" style="${LETRA};font-size:24px;font-weight:600;color:#111315;text-decoration:none"><img src="${escapar(web)}/correo/landu.png" width="116" height="32" alt="Landu" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="padding:32px 28px 16px;border:1px solid #dcd8cf;border-radius:16px;${LETRA};font-size:16px;line-height:1.55;color:#111315">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600">${escapar(c.titulo)}</h1>
${antes.map(parrafo).join('\n')}
${datos ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;font-size:15px;line-height:1.5">${datos}</table>` : ''}
${boton}
${cierre.map(parrafo).join('\n')}
</td></tr>
<tr><td style="padding:20px 4px 0;${LETRA};font-size:13px;line-height:1.5;color:#4a525a">Landu · <a href="${escapar(web)}" style="color:#0e4d58">${escapar(web.replace(/^https?:\/\//, ''))}</a>${c.elegir ? `<br><a href="${escapar(c.elegir)}" style="color:#0e4d58">Elegir qué correos recibo</a>` : ''}</td></tr>
</table>
</td></tr></table>
</body>
</html>`;
  return { texto, html };
}
