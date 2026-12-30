import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

/** Hace de Amazon Transcribe. Dice lo que diga `guion` según los bytes que le lleguen; un número es que falla. */
export async function abrirVoz(guion: (audio: Buffer) => string | number, puerto = 0) {
  const recibidos: { idioma: string; accion: string }[] = [];
  const servidor = createServer((req, res) => {
    if (req.method !== 'POST') return void res.end('voz');
    const trozos: Buffer[] = [];
    req.on('data', (t: Buffer) => trozos.push(t));
    req.on('end', () => {
      const { Media, Language } = JSON.parse(Buffer.concat(trozos).toString()) as {
        Media: { MediaBytes: string };
        Language: string;
      };
      recibidos.push({ idioma: Language, accion: String(req.headers['x-amz-target']) });
      const dice = guion(Buffer.from(Media.MediaBytes, 'base64'));
      res.setHeader('content-type', 'application/x-amz-json-1.1');
      if (typeof dice === 'number') {
        res.statusCode = dice;
        return void res.end(
          JSON.stringify({
            __type:
              dice === 400
                ? 'BadRequestException'
                : dice === 429
                  ? 'LimitExceededException'
                  : 'InternalFailureException',
          }),
        );
      }
      res.end(JSON.stringify({ TranscriptResponse: { Results: { Transcript: dice } } }));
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
