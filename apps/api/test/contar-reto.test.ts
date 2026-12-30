import 'reflect-metadata';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { InicioZona, TextoLeido } from '@landu/contracts';
import { docx, xlsx } from './documentos-prueba';
import { abrirModelo, ultimo, type Contesta, type Recibido } from './modelo-prueba';
import { abrirVoz } from './voz-prueba';
import { abrirZona } from './zona-prueba';

test('contar un reto con un audio y con documentos', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) return t.skip('Sin DATABASE_URL');
  // Las que en AWS pone el propio servicio.
  process.env.AWS_ACCESS_KEY_ID = 'inventada';
  process.env.AWS_SECRET_ACCESS_KEY = 'inventada';
  let dice: string | number = 'Contamos las cajas a mano.';
  const voz = await abrirVoz(() => dice);
  let guion: (r: Recibido) => Contesta = () => ({ texto: 'Hola' });
  const modelo = await abrirModelo((r) => guion(r));
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'landu-contar-'));
  const encendido = {
    ANTHROPIC_API_KEY: 'clave-inventada',
    ASISTENTE_URL: modelo.url,
    ASISTENTE_TOPE_DIARIO: '11',
    ARCHIVOS_DIR: carpeta,
  };
  const z = await abrirZona(url, 'contar', { ...encendido, VOZ_REGION: 'eu-central-1', VOZ_URL: voz.url });
  const muda = await abrirZona(url, 'contarmuda', encendido);
  try {
    const nora = await z.empresa('Conservas Ñora S.L.');
    const ana = await z.acceso(nora, 'Ana Real', 'ana@nora.example');
    const marta = await z.acceso(await z.empresa('Equipo Uno', 'proveedor'), 'Marta Prueba');
    const otra = await z.acceso(await z.empresa('Otra S.L.'), 'Eva Ajena', 'eva@otra.example');
    const manda = (quien: typeof ana, ruta: string, nombre: string, contenido: Buffer) =>
      quien('POST', ruta, contenido, {
        'x-nombre': encodeURIComponent(nombre),
        'content-type': 'application/octet-stream',
      });
    const audio = Buffer.alloc(500, 1);
    const habla = (quien = ana, nombre = 'grabacion.webm', a = audio) => manda(quien, '/asistente/voz', nombre, a);

    // Solo un cliente, con sesión, y solo si está encendido.
    assert.equal(((await ana('GET', '/inicio')).cuerpo as InicioZona).voz, true);
    assert.equal(((await marta('GET', '/inicio')).cuerpo as InicioZona).voz, false);
    const callado = await muda.acceso(await muda.empresa('Muda S.L.'), 'Leo', 'leo@muda.example');
    assert.equal(((await callado('GET', '/inicio')).cuerpo as InicioZona).voz, false);
    assert.equal((await habla(callado)).estado, 503);
    assert.equal((await habla(marta)).estado, 404);
    assert.equal((await manda(marta, '/asistente/leer', 'a.docx', docx('Hola'))).estado, 404);
    for (const ruta of ['voz', 'leer'])
      assert.equal(
        (await z.pide('POST', `/zona/asistente/${ruta}`, { 'content-type': 'application/octet-stream' }, audio)).estado,
        401,
      );
    assert.equal((await habla(ana, 'programa.exe')).estado, 400);
    assert.equal((await habla(ana, 'a.mp3', Buffer.alloc(0))).estado, 400);
    assert.equal((await manda(ana, '/asistente/leer', 'foto.png', audio)).estado, 400);
    assert.equal(voz.recibidos.length, 0);

    // De voz a texto. Lo que no se entiende lo dice, y un fallo de fuera no enseña nada.
    assert.deepEqual((await habla()).cuerpo, { texto: 'Contamos las cajas a mano.', cortado: false });
    assert.deepEqual(voz.recibidos, [{ idioma: 'es', accion: 'Transcribe.TranscribeAudio' }]);
    dice = 'ab '.repeat(6000);
    const largo = (await habla()).cuerpo as TextoLeido;
    assert.ok(largo.cortado && largo.texto.length <= 9_800);
    dice = '';
    assert.match(String(((await habla()).cuerpo as { message: string }).message), /No se oye a nadie/);
    dice = 400;
    assert.equal((await habla()).estado, 422);
    dice = 429;
    assert.match(String(((await habla()).cuerpo as { message: string }).message), /menos de una hora/);
    dice = 500;
    const caida = await habla();
    assert.equal(caida.estado, 503);
    assert.doesNotMatch(JSON.stringify(caida.cuerpo), /InternalFailure/);
    // Nada de eso queda guardado.
    assert.deepEqual(fs.readdirSync(carpeta), []);

    // Un documento: su texto vuelve a quien lo manda, y a la IA le llega sin nombres ni contactos.
    const hoja = docx('En Conservas Ñora, Ana Real cuenta 40 cajas. Avisos a ana@nora.example.');
    const leido = await manda(ana, '/asistente/leer', 'cajas.docx', hoja);
    assert.equal(leido.estado, 200);
    const documentos = [{ nombre: 'cajas de Ana Real.docx', texto: (leido.cuerpo as TextoLeido).texto }];
    assert.match(documentos[0]!.texto, /40 cajas/);
    const pregunta = (quien: typeof ana, mas: object = {}) =>
      quien('POST', '/asistente', { pantalla: '', mensajes: [{ de: 'yo', texto: 'Un reto' }], ...mas });
    assert.equal((await pregunta(ana, { documentos })).estado, 200);
    const enviado = JSON.stringify(modelo.recibidos.at(-1)!.messages);
    assert.match(enviado, /<archivos>.*40 cajas/);
    assert.doesNotMatch(enviado, /Ñora|Ana Real|nora\.example/);
    assert.equal((await pregunta(ana, { documentos: Array(5).fill(documentos[0]) })).estado, 400);
    // Los de un proveedor no se miran.
    await pregunta(marta, { documentos });
    assert.doesNotMatch(JSON.stringify(modelo.recibidos.at(-1)!.messages), /40 cajas/);

    // Uno ya guardado en una idea lo lee el asistente, pero no el de otra empresa.
    const idea = (
      await ana('POST', '/ideas', {
        titulo: 'Cajas a mano',
        descripcion: 'Contamos a mano las cajas de cada pedido.',
        alcance: '',
        origen: 'zona',
        aceptar: false,
        envioId: crypto.randomUUID(),
      })
    ).cuerpo as { id: string };
    const tabla = xlsx([
      ['Cliente', 'Cajas'],
      ['Pepa Secreta', 12],
    ]);
    await manda(ana, `/ideas/${idea.id}/archivos`, 'cajas.xlsx', tabla);
    const conFoto = (await manda(ana, `/ideas/${idea.id}/archivos`, 'foto.png', audio)).cuerpo as {
      archivos: { id: string }[];
    };
    const [excel, foto] = conFoto.archivos.map((a) => a.id);
    const pideLeer = (id: string) => (r: Recibido) =>
      ultimo(r).herramienta ? { texto: 'Leído' } : { usa: 'leer_archivo', con: { id } };
    guion = pideLeer(excel!);
    await pregunta(ana);
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /\[dato personal\] \| 12/);
    assert.doesNotMatch(ultimo(modelo.recibidos.at(-1)!).texto, /Pepa/);
    await pregunta(otra);
    assert.deepEqual(ultimo(modelo.recibidos.at(-1)!).mal, true);
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /No existe/);
    guion = pideLeer(foto!);
    await pregunta(ana);
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /no tiene texto/);

    // Si el archivo se ha perdido del disco, el asistente contesta igual.
    fs.rmSync(carpeta, { recursive: true });
    guion = pideLeer(excel!);
    assert.equal((await pregunta(ana)).estado, 200);
    assert.match(ultimo(modelo.recibidos.at(-1)!).texto, /no se puede abrir ahora/);

    // Los audios cuentan en el tope del día: cuestan dinero.
    dice = 'Hola';
    guion = () => ({ texto: 'Hola' });
    const estados = [];
    for (let i = 0; i < 3; i++) estados.push((await habla()).estado);
    assert.deepEqual(estados, [200, 409, 409]);
  } finally {
    await z.cerrar();
    await muda.cerrar();
    await voz.cerrar();
    await modelo.cerrar();
    fs.rmSync(carpeta, { recursive: true, force: true });
  }
});
