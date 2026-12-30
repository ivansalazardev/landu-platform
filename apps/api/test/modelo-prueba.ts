import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

/** Lo que recibe el modelo, para comprobar qué sale del servicio. */
export interface Recibido {
  system: { text: string }[];
  tools: { name: string }[];
  tool_choice: { type: string };
  messages: {
    role: string;
    content: string | { type: string; text?: string; content?: string; is_error?: boolean }[];
  }[];
}
export type Contesta =
  | { texto: string }
  | { usa: string; con: object }
  | { para: string }
  | { trozos: { type: string }[] }
  | { falla: number };

/** Un modelo de mentira: contesta lo que diga `guion`. Las pruebas no llaman a ningún servicio de fuera ni cuestan. */
export async function abrirModelo(guion: (r: Recibido) => Contesta, puerto = 0) {
  const recibidos: Recibido[] = [];
  const servidor: Server = createServer((req, res) => {
    if (req.method !== 'POST') return void res.end('modelo');
    const trozos: Buffer[] = [];
    req.on('data', (t: Buffer) => trozos.push(t));
    req.on('end', () => {
      const r = JSON.parse(Buffer.concat(trozos).toString()) as Recibido;
      recibidos.push(r);
      const c = guion(r);
      res.setHeader('content-type', 'application/json');
      if ('falla' in c) {
        res.statusCode = c.falla;
        return void res.end('{"type":"error","error":{"type":"api_error","message":"no"}}');
      }
      const content =
        'usa' in c
          ? [{ type: 'tool_use', id: `t${recibidos.length}`, name: c.usa, input: c.con }]
          : 'texto' in c
            ? [{ type: 'text', text: c.texto }]
            : 'trozos' in c
              ? c.trozos
              : [];
      const stop_reason = 'usa' in c || 'trozos' in c ? 'tool_use' : 'para' in c ? c.para : 'end_turn';
      const usage = {
        input_tokens: 100,
        output_tokens: 10,
        cache_read_input_tokens: 5,
        cache_creation_input_tokens: 1,
      };
      res.end(
        JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'prueba', content, stop_reason, usage }),
      );
    });
  });
  await new Promise<void>((listo) => servidor.listen(puerto, '127.0.0.1', listo));
  return {
    url: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
    recibidos,
    cerrar: () => {
      servidor.closeAllConnections();
      return new Promise((listo) => servidor.close(listo));
    },
  };
}

const bloques = (m: Recibido['messages'][number]) =>
  typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content;
/** Lo último que se le ha devuelto: la pregunta de la persona o el resultado de una herramienta. */
export function ultimo(r: Recibido) {
  const b = bloques(r.messages.at(-1)!).at(-1)! as {
    type: string;
    text?: string;
    content?: string;
    is_error?: boolean;
  };
  return { herramienta: b.type === 'tool_result', texto: b.text ?? b.content ?? '', mal: Boolean(b.is_error) };
}
