import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { RetosConfigSchema } from '../src/retos/config';
import { crearEnvio, motivo } from '../src/retos/correo';

const base = {
  DATABASE_URL: 'postgresql://x',
  CORS_ORIGIN: 'https://web.test',
  AVISOS_DE: 'landu@landu.example',
  AVISOS_PARA: 'equipo@landu.example',
};

test('SES sustituye a SMTP, solo en la Unión Europea', () => {
  const vale = (mas: object) => RetosConfigSchema.safeParse({ ...base, ...mas }).success;
  assert.equal(vale({ SES_REGION: 'eu-south-2' }), true);
  assert.equal(vale({ SES_REGION: 'eu-south-2', SMTP_URL: 'smtp://correo.test' }), true);
  assert.equal(vale({ SES_REGION: 'us-east-1' }), false);
  assert.equal(vale({}), false, 'remitente sin forma de enviar');
});

test('los correos salen por SES con su remitente, en texto y con diseño', async () => {
  process.env.AWS_ACCESS_KEY_ID ??= 'inventada';
  process.env.AWS_SECRET_ACCESS_KEY ??= 'inventada';
  const pedidos: { ruta: string; firma: string; cuerpo: string }[] = [];
  let rechaza = false;
  const servidor = createServer((req, res) => {
    let cuerpo = '';
    req.on('data', (t) => (cuerpo += t));
    req.on('end', () => {
      pedidos.push({ ruta: `${req.method} ${req.url}`, firma: req.headers.authorization ?? '', cuerpo });
      res.writeHead(rechaza ? 400 : 200, {
        'content-type': 'application/json',
        ...(rechaza ? { 'x-amzn-errortype': 'MessageRejected' } : {}),
      });
      res.end(JSON.stringify(rechaza ? { message: 'Email address is not verified.' } : { MessageId: 'uno' }));
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo));
  try {
    const enviar = crearEnvio(
      RetosConfigSchema.parse({
        ...base,
        // Aunque siga puesto, no se usa: no hay nadie en esa dirección.
        SMTP_URL: 'smtp://127.0.0.1:1',
        SES_REGION: 'eu-south-2',
        SES_URL: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`,
      }),
    )!;
    const aviso = { para: 'ana@example.com', asunto: 'Tienes un mensaje nuevo', texto: 'Hola', html: '<p>Hola</p>' };
    await enviar(aviso);
    await enviar({ ...aviso, para: undefined });
    assert.equal(pedidos[0]!.ruta, 'POST /v2/email/outbound-emails');
    assert.match(pedidos[0]!.firma, /\/eu-south-2\/ses\/aws4_request/);
    const [uno, dos] = pedidos.map((p) => JSON.parse(p.cuerpo));
    assert.deepEqual(uno.Destination.ToAddresses, ['ana@example.com']);
    assert.deepEqual(dos.Destination.ToAddresses, ['equipo@landu.example']);
    const carta = Buffer.from(uno.Content.Raw.Data, 'base64').toString();
    assert.match(carta, /From: Landu <landu@landu\.example>/);
    assert.match(carta, /text\/plain[^]*text\/html/);

    // Si SES no lo admite, falla: la cola lo reintenta.
    rechaza = true;
    const fallo = await enviar(aviso).then(() => null, motivo);
    assert.match(fallo!, /MessageRejected/);
    assert.doesNotMatch(fallo!, /verified/);
  } finally {
    servidor.close();
  }
});
