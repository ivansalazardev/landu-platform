import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import type { InicioZona, PlataformaPanel, RetoAbierto } from '@landu/contracts';
import { CUALQUIERA, type Idea } from '@landu/core';
import type { DbConnection } from '@landu/db';
import { ArchivosService } from '../src/zona/archivos.service';
import { abrirZona } from './zona-prueba';

const NUEVA = {
  titulo: 'Partes copiados a mano',
  descripcion: 'Cada día copiamos unos 40 partes de papel a una hoja de cálculo.',
  alcance: '',
  origen: 'zona',
  aceptar: false,
};
const PERFIL = { ofrece: 'ambos', tipo: 'empresa', provincia: 'Bizkaia', trabajo: 'ambos', anos: 12 };
const ENTREGA = { titulo: 'Prueba', importeCent: 600_000, vence: '2099-02-01', criterios: ['Lee el 90 %'] };

test('de la idea al reto: preguntas, archivos, aceptación y a quién le llega', async (t) => {
  if (!process.env.DATABASE_URL) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const carpeta = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'landu-')), 'archivos');
  const z = await abrirZona(process.env.DATABASE_URL, 'ideacion', { ARCHIVOS_DIR: carpeta, ARCHIVOS_TOPE_MB: '1' });
  try {
    const nora = await z.empresa('Conservas Ñora S.L.');
    const ana = await z.acceso(nora, 'Ana Real', 'ana@nora.example');
    await ana('PUT', '/dominio', { activo: true });
    const luis = (await z.entrar('luis.gil@nora.example'))!;
    const eva = (await z.entrar('eva.mas@nora.example'))!;
    const otra = await z.acceso(await z.empresa('Talleres Dos'), 'Pol Otro', 'pol@dos.example');
    const ids = {
      cerca: await z.empresa('Equipo Cerca', 'proveedor'),
      lejos: await z.empresa('Equipo Lejos', 'proveedor'),
      amigo: await z.empresa('Equipo Amigo', 'proveedor'),
      callado: await z.empresa('Equipo Callado', 'proveedor'),
    };
    const cerca = await z.acceso(ids.cerca, 'Marta', 'marta@cerca.example');
    const lejos = await z.acceso(ids.lejos, 'Leo', 'leo@lejos.example');
    const amigo = await z.acceso(ids.amigo, 'Aitor', 'aitor@amigo.example');
    const callado = await z.acceso(ids.callado, 'Cai', 'cai@callado.example');
    assert.equal((await cerca('PUT', '/perfil', PERFIL)).estado, 204);
    assert.equal((await lejos('PUT', '/perfil', { ...PERFIL, provincia: 'Cádiz' })).estado, 204);
    assert.equal((await amigo('PUT', '/perfil', { ...PERFIL, provincia: 'fuera', tipo: 'freelance' })).estado, 204);
    assert.equal((await lejos('PUT', '/perfil', { ...PERFIL, provincia: 'Atlántida' })).estado, 400);
    assert.equal((await ana('PUT', '/perfil', PERFIL)).estado, 404);
    assert.equal((await luis('PUT', '/perfil', PERFIL)).estado, 403);
    // El cliente tiene los datos de su empresa, y no se confunden con el perfil de un proveedor.
    const datos = { sector: 'logistica', provincia: 'Bizkaia' };
    assert.equal((await ana('PUT', '/empresa', { ...datos, provincia: 'Atlántida' })).estado, 400);
    assert.equal((await ana('PUT', '/empresa', { ...datos, sector: 'inventado' })).estado, 400);
    assert.equal((await cerca('PUT', '/empresa', datos)).estado, 404);
    assert.equal((await luis('PUT', '/empresa', datos)).estado, 403);
    assert.equal(((await ana('GET', '/inicio')).cuerpo as InicioZona).yo.datos, null);
    assert.equal((await ana('PUT', '/empresa', datos)).estado, 204);
    const { yo } = (await ana('GET', '/inicio')).cuerpo as InicioZona;
    assert.deepEqual([yo.datos, yo.perfil], [datos, null]);
    assert.equal(((await cerca('GET', '/inicio')).cuerpo as InicioZona).yo.datos, null);
    assert.equal(((await cerca('GET', '/inicio')).cuerpo as InicioZona).yo.perfil!.anos, 12);
    // Probando provincias se sabría dónde está un cliente. Lo demás se cambia cuando se quiera.
    assert.equal((await cerca('PUT', '/perfil', { ...PERFIL, provincia: 'Sevilla' })).estado, 409);
    assert.equal((await cerca('PUT', '/perfil', { ...PERFIL, anos: 13 })).estado, 204);

    // Se va desarrollando con preguntas y respuestas. Cada una avisa a la otra parte.
    const { id } = (await luis('POST', '/ideas', { ...NUEVA, envioId: randomUUID() })).cuerpo as Idea;
    await z.llegan();
    const dice = (quien: typeof ana, texto: string) => quien('POST', `/ideas/${id}/mensajes`, { texto });
    assert.equal((await dice(ana, '¿Cuántos partes son?')).estado, 200);
    assert.deepEqual(await z.llegan(), ['luis.gil@nora.example: Te han escrito en una idea']);
    const contada = (await dice(luis, 'Unos 40 al día')).cuerpo as Idea;
    assert.deepEqual(
      contada.mensajes.map((m) => [m.persona, m.texto]),
      [
        ['Ana Real', '¿Cuántos partes son?'],
        ['Luis Gil', 'Unos 40 al día'],
      ],
    );
    assert.equal(contada.version, 0, 'conversar no pisa lo que otro esté decidiendo');
    assert.deepEqual(await z.llegan(), ['ana@nora.example: Te han escrito en una idea']);
    // La idea de un responsable: la respuesta le llega a quien ha preguntado.
    const olga = await z.acceso(nora, 'Olga Real', 'olga@nora.example');
    const deAna = (await ana('POST', '/ideas', { ...NUEVA, envioId: randomUUID() })).cuerpo as Idea;
    await z.llegan();
    await olga('POST', `/ideas/${deAna.id}/mensajes`, { texto: '¿Y los domingos?' });
    assert.deepEqual(await z.llegan(), ['ana@nora.example: Te han escrito en una idea']);
    await ana('POST', `/ideas/${deAna.id}/mensajes`, { texto: 'También' });
    assert.deepEqual(await z.llegan(), ['olga@nora.example: Te han escrito en una idea']);
    for (const ajeno of [eva, otra, cerca]) assert.equal((await dice(ajeno, 'Hola')).estado, 404);
    assert.equal((await dice(luis, '  ')).estado, 400);

    // Archivos: cualquiera que vea la idea los añade; nadie más los abre.
    const sube = (quien: typeof ana, nombre: string, contenido: Buffer | Readable, tipo = 'application/octet-stream') =>
      quien('POST', `/ideas/${id}/archivos`, contenido, {
        'x-nombre': encodeURIComponent(nombre),
        'content-type': tipo,
      });
    const conUno = await sube(luis, 'Línea Ñora.mp4', Buffer.from('0123456789'));
    assert.equal(conUno.estado, 201);
    const video = (conUno.cuerpo as Idea).archivos[0]!;
    assert.deepEqual(
      [video.nombre, video.bytes, video.persona, video.compartido],
      ['Línea Ñora.mp4', 10, 'Luis Gil', null],
    );
    for (const [nombre, contenido, estado] of [
      ['pagina.html', 'x', 400],
      ['dibujo.svg', 'x', 400],
      ['../fuera.pdf', 'x', 400],
      ['salto\n.pdf', 'x', 400],
      ['vacio.pdf', '', 400],
    ] as const)
      assert.equal((await sube(luis, nombre, Buffer.from(contenido))).estado, estado, nombre);
    assert.equal((await sube(luis, 'a.pdf', Buffer.from('{}'), 'application/json')).estado, 400);
    assert.equal((await sube(luis, 'enorme.pdf', Buffer.alloc(26 * 1024 * 1024))).estado, 413);
    // Sin decir cuánto ocupa, se corta al contarlo.
    const aTrozos = Readable.from(Array.from({ length: 26 }, () => Buffer.alloc(1024 * 1024)));
    assert.equal((await sube(luis, 'enorme.pdf', aTrozos)).estado, 413);
    assert.equal(
      (await sube(luis, 'grande.pdf', Buffer.alloc(1024 * 1024))).estado,
      409,
      'pasa del espacio de su empresa',
    );
    for (const ajeno of [eva, otra, cerca]) {
      assert.equal((await sube(ajeno, 'a.pdf', Buffer.from('x'))).estado, 404);
      assert.equal((await ajeno('GET', `/archivos/${video.id}`)).estado, 404);
    }
    assert.equal((await z.pide('GET', `/zona/archivos/${video.id}`)).estado, 401);
    // Muchas a la vez no se saltan el espacio: solo unas pocas llegan a escribirse.
    const juntas = await Promise.all(
      Array.from({ length: 8 }, () => sube(luis, 'a.pdf', Readable.from([Buffer.alloc(900 * 1024)]))),
    );
    const guardadas = juntas.filter((r) => r.estado === 201);
    assert.ok(guardadas.length <= 1 && juntas.every((r) => [201, 409].includes(r.estado)));
    for (const a of ((await ana('GET', `/ideas/${id}`)).cuerpo as Idea).archivos.slice(1))
      await ana('DELETE', `/ideas/${id}/archivos/${a.id}`);
    // Lo que no se ha guardado tampoco se queda en el disco.
    assert.deepEqual(fs.readdirSync(carpeta), [video.id]);
    const abierto = await ana('GET', `/archivos/${video.id}`);
    assert.equal(abierto.crudo.toString(), '0123456789');
    assert.equal(abierto.cabeceras['content-type'], 'video/mp4');
    assert.equal(abierto.cabeceras['x-content-type-options'], 'nosniff');
    assert.match(
      String(abierto.cabeceras['content-disposition']),
      /^inline; filename\*=UTF-8''L%C3%ADnea%20%C3%91ora\.mp4$/,
    );
    // Safari pide los vídeos a trozos.
    for (const [rango, estado, texto] of [
      ['bytes=2-4', 206, '234'],
      ['bytes=8-', 206, '89'],
      ['bytes=-3', 206, '789'],
      ['bytes=5-99', 206, '56789'],
      ['bytes=10-', 416, ''],
      ['otra cosa', 200, '0123456789'],
    ] as const) {
      const r = await ana('GET', `/archivos/${video.id}`, undefined, { range: rango });
      assert.deepEqual([r.estado, r.crudo.toString()], [estado, texto], rango);
    }
    const informe = ((await sube(ana, 'Informe.pdf', Buffer.from('pdf'))).cuerpo as Idea).archivos[1]!;
    assert.match(String((await ana('GET', `/archivos/${informe.id}`)).cabeceras['content-disposition']), /^attachment/);
    const sobra = ((await sube(luis, 'Sobra.txt', Buffer.from('txt'))).cuerpo as Idea).archivos[2]!;
    assert.equal((await luis('DELETE', `/ideas/${id}/archivos/${informe.id}`)).estado, 404, 'no lo ha puesto él');
    assert.equal((await otra('DELETE', `/ideas/${id}/archivos/${sobra.id}`)).estado, 404);
    assert.equal(((await luis('DELETE', `/ideas/${id}/archivos/${sobra.id}`)).cuerpo as Idea).archivos.length, 2);
    assert.equal(fs.existsSync(path.join(carpeta, sobra.id)), false);
    assert.deepEqual(((await z.landu('')) as PlataformaPanel).archivos, [], 'Landu no ve lo que no se le ha mandado');

    // Aceptada, se busca fuera: solo cerca, y además uno con el que ya ha trabajado.
    let idea = (await ana('GET', `/ideas/${id}`)).cuerpo as Idea;
    const decide = async (accion: object) => {
      const r = await ana('POST', `/ideas/${id}/acciones`, { version: idea.version, accion });
      if (r.estado === 200) idea = r.cuerpo as Idea;
      return r;
    };
    await decide({ tipo: 'aceptar' });
    const busqueda = {
      criterios: { ...CUALQUIERA, ambito: 'zona', provincias: ['Bizkaia'], experiencia: 'senior' },
      paraTodos: true,
      invitados: [ids.amigo],
      sector: 'industria',
      provincia: 'Bizkaia',
      presupuesto: '15_40',
      requisitos: 'Seguro de responsabilidad civil',
      proponerAntes: '2098-12-01',
    };
    assert.equal((await decide({ tipo: 'buscar', busqueda })).estado, 409, 'aún no ha trabajado con él');
    await z.landu('/proyectos', {
      titulo: 'Anterior',
      resumen: '',
      condiciones: '',
      clienteId: nora,
      proveedorId: ids.amigo,
      entregas: [ENTREGA],
    });
    const sinProvincia = { ...busqueda, criterios: { ...busqueda.criterios, provincias: [] } };
    assert.equal((await decide({ tipo: 'buscar', busqueda: sinProvincia })).estado, 409);
    assert.equal((await decide({ tipo: 'buscar', busqueda })).estado, 200);
    assert.equal((await ana('DELETE', `/ideas/${id}/archivos/${informe.id}`)).estado, 409, 'ya lo tiene Landu');

    // Landu lo abre con lo que ha pedido el cliente y decide qué archivos enseña.
    const panel = (await z.landu('')) as PlataformaPanel;
    const e = panel.entrantes[0]!;
    assert.deepEqual([e.busqueda!.criterios.provincias, e.sector, e.presupuesto], [['Bizkaia'], 'industria', '15_40']);
    assert.deepEqual(
      panel.archivos.map((a) => [a.id, a.entranteId]),
      [
        [video.id, e.id],
        [informe.id, e.id],
      ],
    );
    const alta = {
      entranteId: e.id,
      clienteId: nora,
      clienteNuevo: '',
      ficha: {
        titulo: NUEVA.titulo,
        descripcion: NUEVA.descripcion,
        alcance: '',
        sector: 'Industria',
        zona: 'Norte',
        presupuesto: '',
        requisitos: e.busqueda!.requisitos,
      },
      criterios: e.busqueda!.criterios,
      paraTodos: e.busqueda!.paraTodos,
      proponerAntes: '2098-12-01',
    };
    await assert.rejects(() => z.landu('/retos', { ...alta, proponerAntes: '2026-01-01' }), /ya ha pasado/);
    const { id: reto } = (await z.landu('/retos', alta)) as { id: string };
    await assert.rejects(
      () => z.landu(`/archivos/${video.id}/compartir`, { nombre: 'Vídeo de Conservas Ñora' }),
      /quién es/,
    );
    await z.landu(`/archivos/${video.id}/compartir`, { nombre: 'Vídeo de la línea' });
    const mira = async (quien: typeof ana) => await quien('GET', `/retos/${reto}`);
    const deCliente = (await mira(ana)).cuerpo as RetoAbierto;
    assert.deepEqual(deCliente.archivos, [{ id: video.id, nombre: 'Vídeo de la línea.mp4', bytes: 10 }]);
    assert.equal((await cerca('GET', `/archivos/${video.id}`)).estado, 404, 'todavía no se ha publicado');
    await z.llegan();
    const { version } = deCliente.reto;
    assert.equal((await ana('POST', `/retos/${reto}/acciones`, { tipo: 'publicar', version })).estado, 200);

    // Llega al que cumple y al elegido, y para los demás no existe.
    assert.deepEqual(await z.llegan(), [
      'aitor@amigo.example: Landu te invita a un reto',
      'marta@cerca.example: Hay un reto nuevo',
    ]);
    for (const no of [lejos, callado]) {
      assert.equal((await mira(no)).estado, 404);
      assert.deepEqual(((await no('GET', '/inicio')).cuerpo as InicioZona).retos, []);
      assert.equal((await no('GET', `/archivos/${video.id}`)).estado, 404);
      const pregunta = { tipo: 'mensaje', candidaturaId: null, texto: 'Hola' };
      assert.equal((await no('POST', `/retos/${reto}/acciones`, pregunta)).estado, 404);
    }
    const visto = (await mira(cerca)).cuerpo as RetoAbierto;
    assert.deepEqual([visto.reto.criterios.ambito, visto.reto.criterios.provincias], ['zona', []]);
    assert.doesNotMatch(JSON.stringify(visto), /Ñora|Bizkaia|Ana/);
    assert.equal((await mira(amigo)).estado, 200);
    const suVideo = await cerca('GET', `/archivos/${video.id}`);
    assert.equal(suVideo.crudo.toString(), '0123456789');
    assert.match(String(suVideo.cabeceras['content-disposition']), /V%C3%ADdeo%20de%20la%20l%C3%ADnea\.mp4$/);
    assert.equal((await cerca('GET', `/archivos/${informe.id}`)).estado, 404, 'no está compartido');

    // Si se abre a más, solo se avisa a los que no les llegaba.
    const abre = { tipo: 'configurar', criterios: { ...CUALQUIERA, ambito: 'nacional' }, paraTodos: true };
    assert.equal((await cerca('POST', `/retos/${reto}/acciones`, abre)).estado, 409);
    assert.equal((await ana('POST', `/retos/${reto}/acciones`, abre)).estado, 200);
    assert.deepEqual(await z.llegan(), ['leo@lejos.example: Hay un reto nuevo']);
    assert.equal((await mira(lejos)).estado, 200);
    assert.equal((await mira(callado)).estado, 404, 'sin perfil no se sabe si cumple');
    // Landu puede dejar de enseñarlo.
    await z.landu(`/archivos/${video.id}/compartir`, { nombre: null });
    assert.equal((await cerca('GET', `/archivos/${video.id}`)).estado, 404);
  } finally {
    await z.cerrar();
    fs.rmSync(path.dirname(carpeta), { recursive: true });
  }
});

test('al arrancar se borra solo lo que dejó una subida cortada', async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'landu-'));
  const [bueno, cortado, reciente] = [randomUUID(), randomUUID(), randomUUID()];
  for (const n of [bueno, cortado, reciente, 'ajeno.txt']) fs.writeFileSync(path.join(carpeta, n), 'x');
  const ayer = Date.now() / 1000 - 86_400;
  for (const n of [bueno, cortado, 'ajeno.txt']) fs.utimesSync(path.join(carpeta, n), ayer, ayer);
  const db = { pool: { query: () => Promise.resolve({ rows: [{ id: bueno }] }) } };
  await new ArchivosService(db as unknown as DbConnection, carpeta, 1).limpiar();
  assert.deepEqual(fs.readdirSync(carpeta).sort(), [bueno, reciente, 'ajeno.txt'].sort());
  fs.rmSync(carpeta, { recursive: true });
});
