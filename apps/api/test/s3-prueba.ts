import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

/** Quita las marcas de cada trozo con las que el SDK manda lo que ocupa y su suma de comprobación. */
function juntar(cuerpo: Buffer): Buffer {
  const partes: Buffer[] = [];
  for (let i = 0; ;) {
    const fin = cuerpo.indexOf('\r\n', i);
    const ocupa = parseInt(cuerpo.subarray(i, fin).toString(), 16);
    if (!ocupa) return Buffer.concat(partes);
    partes.push(cuerpo.subarray(fin + 2, fin + 2 + ocupa));
    i = fin + 4 + ocupa;
  }
}

/** Hace de Amazon S3: guarda, lee a trozos y borra. Con `falla`, ese método contesta que no puede; `callado`, no contesta hasta `soltar`. */
export async function abrirS3() {
  const objetos = new Map<string, Buffer>();
  const estado: { falla: 'PUT' | 'GET' | 'DELETE' | null; callado: boolean; pedidos: string[] } = {
    falla: null,
    callado: false,
    pedidos: [],
  };
  const esperan: (() => void)[] = [];
  const servidor = createServer((req, res) => {
    const trozos: Buffer[] = [];
    req.on('data', (t: Buffer) => trozos.push(t));
    req.on('end', () => {
      const clave = decodeURIComponent(new URL(req.url!, 'http://s3').pathname.slice(1));
      estado.pedidos.push(`${req.method} ${clave}`);
      const no = (codigo: number, motivo: string) => {
        res.writeHead(codigo, { 'content-type': 'application/xml' });
        res.end(`<Error><Code>${motivo}</Code></Error>`);
      };
      if (!req.headers.authorization?.startsWith('AWS4-HMAC-SHA256 ')) return no(403, 'AccessDenied');
      if (req.method === estado.falla) return no(403, 'AccessDenied');
      if (req.method === 'PUT') {
        const cuerpo = Buffer.concat(trozos);
        objetos.set(clave, req.headers['content-encoding'] === 'aws-chunked' ? juntar(cuerpo) : cuerpo);
        return void res.end();
      }
      if (req.method === 'DELETE') {
        objetos.delete(clave);
        const contesta = () => void res.writeHead(204).end();
        if (estado.callado) esperan.push(contesta);
        else contesta();
        return;
      }
      const hay = objetos.get(clave);
      if (!hay) return no(404, 'NoSuchKey');
      const [, desde, hasta] = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range ?? '')!;
      res.writeHead(206).end(hay.subarray(Number(desde), Number(hasta) + 1));
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo));
  return {
    url: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
    objetos,
    estado,
    soltar: () => esperan.splice(0).forEach((contesta) => contesta()),
    cerrar: () => {
      servidor.closeAllConnections();
      return new Promise((listo) => servidor.close(listo));
    },
  };
}
