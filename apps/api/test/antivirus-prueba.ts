import { createServer, type AddressInfo, type Socket } from 'node:net';

/** El archivo que usan todos los antivirus para probarse. Es inofensivo. En dos partes, para que nadie borre este. */
export const EICAR = ['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'].join('');

const firma = (b: Buffer) =>
  b.includes(EICAR) ? 'Eicar-Test-Signature' : /^(Heuristics\.\S+)/.exec(b.toString('latin1', 0, 80))?.[1];

/** Hace de ClamAV: entiende lo mismo que él y encuentra `EICAR` y lo que empiece por `Heuristics.`. */
export async function abrirAntivirus(puerto = 0) {
  const recibidos: Buffer[] = [];
  const estado = { firmas: new Date(), contesta: null as string | null, callado: false };
  const abiertas = new Set<Socket>();
  const servidor = createServer((s) => {
    abiertas.add(s);
    s.on('close', () => abiertas.delete(s)).on('error', () => undefined);
    let b = Buffer.alloc(0);
    s.on('data', (d: Buffer) => {
      b = Buffer.concat([b, d]);
      if (b.toString('latin1').startsWith('zVERSION\0'))
        return void s.end(`ClamAV 1.5.5/28224/${estado.firmas.toUTCString()}\0`);
      const orden = 'zINSTREAM\0'.length;
      const trozos: Buffer[] = [];
      for (let en = orden; b.length >= en + 4;) {
        const ocupa = b.readUInt32BE(en);
        if (!ocupa) {
          const todo = Buffer.concat(trozos);
          recibidos.push(todo);
          if (estado.callado) return;
          const hay = firma(todo);
          return void s.end(`${estado.contesta ?? (hay ? `stream: ${hay} FOUND` : 'stream: OK')}\0`);
        }
        trozos.push(b.subarray(en + 4, en + 4 + ocupa));
        en += 4 + ocupa;
      }
    });
  });
  await new Promise<void>((listo) => servidor.listen(puerto, '127.0.0.1', listo));
  return {
    url: `tcp://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
    recibidos,
    estado,
    cerrar: () => {
      for (const s of abiertas) s.destroy();
      return new Promise((listo) => servidor.close(listo));
    },
  };
}
