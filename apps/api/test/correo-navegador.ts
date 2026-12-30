import { createServer as abrirHttp } from 'node:http';
import { createServer } from 'node:net';

/**
 * El buzón de las pruebas de navegador: `tsx test/correo-navegador.ts 3204 3205`. Recibe por SMTP y enseña por HTTP el
 * último correo de cada persona, `/?para=ana@x.example`. Nada sale de este ordenador.
 */
const [smtp, http] = process.argv.slice(2).map(Number);
const ultimos = new Map<string, string>();
const legible = (t: string) =>
  t
    .replace(/=\r\n/g, '')
    .replace(/(=[0-9A-F]{2})+/g, (h) => Buffer.from(h.replaceAll('=', ''), 'hex').toString('utf8'));

createServer((s) => {
  const para: string[] = [];
  let datos: string | null = null;
  let resto = '';
  s.write('220 prueba\r\n');
  s.on('error', () => undefined);
  s.on('data', (t) => {
    resto += t.toString();
    for (let fin = resto.indexOf('\r\n'); fin >= 0; fin = resto.indexOf('\r\n')) {
      const linea = resto.slice(0, fin);
      resto = resto.slice(fin + 2);
      if (datos !== null) {
        if (linea !== '.') datos += `${linea}\r\n`;
        else {
          for (const p of para.splice(0)) ultimos.set(p, legible(datos));
          datos = null;
          s.write('250 ok\r\n');
        }
      } else if (/^RCPT TO:/i.test(linea)) {
        para.push(/<(.+)>/.exec(linea)![1]!.toLowerCase());
        s.write('250 ok\r\n');
      } else if (/^DATA/i.test(linea)) {
        datos = '';
        s.write('354 sigue\r\n');
      } else if (/^QUIT/i.test(linea)) s.end('221 adiós\r\n');
      else s.write('250 ok\r\n');
    }
  });
}).listen(smtp, '127.0.0.1');

abrirHttp((req, res) => {
  const para = new URL(req.url!, 'http://x').searchParams.get('para');
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.end(para ? (ultimos.get(para) ?? '') : 'buzón');
}).listen(http, '127.0.0.1');
