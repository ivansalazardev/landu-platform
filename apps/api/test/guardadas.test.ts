import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { GuardadasZona } from '@landu/contracts';
import { SELECCION } from '@landu/core';
import { abrirZona } from './zona-prueba';

const DIA = 86_400_000;
const HOY = Date.now();
const dentro = (dias: number) => new Date(HOY + dias * DIA);

test('guardar una licitación y recibir el aviso antes de que cierre, contra PostgreSQL', async (t) => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  const z = await abrirZona(url, 'guardadas');
  try {
    const licitacion = (ruta: string, dias: number, estado = 'PUB') =>
      z.db.pool.query(
        `INSERT INTO licitaciones (id, ruta, estado, cierra, actualizado, datos) VALUES ($1, $1, $2, $3, now(), $4)
         ON CONFLICT (id) DO UPDATE SET estado = $2, cierra = $3, datos = $4`,
        [
          ruta,
          estado,
          dentro(dias),
          {
            ...{ id: ruta, numero: ruta.split('-').pop(), estado, procedimiento: '1', titulo: `Título de ${ruta}` },
            ...{ organismo: 'Ayuntamiento Inventado', zona: 'Madrid', tecnologia: 'Software de gestión' },
            ...{ expediente: 'X', cpv: ['48000000'], importe: 1000, estimado: null, duracion: '', criterios: [] },
            ...{ solvencia: [], enlace: 'https://fuente.example/1', cierra: dentro(dias).toISOString() },
            actualizado: new Date(HOY).toISOString(),
          },
        ],
      );
    await licitacion('erp-inventado-1', 20);
    await licitacion('web-inventada-2', 5);
    await licitacion('ya-cerrada-3', -1);
    await licitacion('todavia-no-4', 30, 'PRE');

    const uno = await z.empresa('Equipo Uno', 'proveedor');
    const marta = await z.acceso(uno, 'Marta Prueba', 'marta@uno.example');
    const luis = await z.acceso(uno, 'Luis Prueba', 'luis@uno.example');
    const dos = await z.acceso(await z.empresa('Equipo Dos', 'proveedor'), 'Eva Prueba', 'eva@dos.example');
    const sinCorreo = await z.acceso(await z.empresa('Equipo Tres', 'proveedor'), 'Iker Prueba');
    const cliente = await z.acceso(await z.empresa('Cliente', 'cliente'), 'Ana Prueba', 'ana@cliente.example');
    await z.llegan();
    const lista = (r: { estado: number; cuerpo: unknown }) => {
      assert.equal(r.estado, 200, JSON.stringify(r.cuerpo));
      return r.cuerpo as GuardadasZona;
    };
    const rutas = (g: GuardadasZona) => g.guardadas.map((x) => x.licitacion.ruta);
    const ver = async (quien = marta) => lista(await quien('GET', '/licitaciones'));

    // Sin sesión, desde un cliente, con una que no existe, un anuncio previo o una cerrada, no se guarda nada.
    assert.equal((await z.pide('GET', '/zona/licitaciones')).estado, 401);
    assert.equal((await z.pide('PUT', '/zona/licitaciones/erp-inventado-1')).estado, 401);
    for (const metodo of ['PUT', 'DELETE'] as const)
      assert.equal((await cliente(metodo, '/licitaciones/erp-inventado-1')).estado, 404);
    assert.equal((await cliente('GET', '/licitaciones')).estado, 404);
    for (const r of ['no-existe-9', 'todavia-no-4', '%27%20OR%201=1'])
      assert.equal((await marta('PUT', `/licitaciones/${r}`)).estado, 404, r);
    assert.equal((await marta('PUT', '/licitaciones/ya-cerrada-3')).estado, 409);
    assert.deepEqual(await ver(), { guardadas: [], porCorreo: true });

    // Guardar dos veces no la duplica. Las ve toda la empresa y nadie más. La que antes cierra va delante.
    const aLaVez = await Promise.all(
      [marta, luis, marta, luis].map((quien) => quien('PUT', '/licitaciones/erp-inventado-1')),
    );
    assert.deepEqual(
      aLaVez.map((r) => r.estado),
      [200, 200, 200, 200],
    );
    const g = lista(await marta('PUT', '/licitaciones/web-inventada-2'));
    assert.deepEqual(rutas(g), ['web-inventada-2', 'erp-inventado-1']);
    assert.deepEqual(
      g.guardadas.map((x) => x.avisos),
      [[dentro(3).toISOString()], [dentro(13).toISOString(), dentro(18).toISOString()]],
    );
    assert.deepEqual(await ver(luis), g);
    assert.deepEqual(rutas(await ver(dos)), []);
    // Quitar la de otro no hace nada.
    await dos('DELETE', '/licitaciones/erp-inventado-1');
    assert.equal(rutas(await ver()).length, 2);
    // A quien no tiene correo no se le promete ninguno.
    const sin = lista(await sinCorreo('PUT', '/licitaciones/erp-inventado-1'));
    assert.equal(sin.porCorreo, false);
    assert.deepEqual(sin.guardadas[0]!.avisos, []);
    // Las elegidas a mano se guardan aunque no se haya cargado nada.
    const elegida = SELECCION.find((s) => new Date(s.cierra) > new Date());
    if (elegida) {
      assert.ok(rutas(lista(await dos('PUT', `/licitaciones/${elegida.ruta}`))).includes(elegida.ruta));
      await dos('DELETE', `/licitaciones/${elegida.ruta}`);
    }

    const llegan = async (dias: number) => {
      // Dos copias del servicio a la vez: sale uno.
      await Promise.all([z.guardadas.avisar(dentro(dias)), z.guardadas.avisar(dentro(dias))]);
      return (await z.llegan()).map((x) => x.split(':')[0]);
    };
    const LOS_DOS = ['luis@uno.example', 'marta@uno.example'];
    // La segunda ya estaba en su última semana al guardarla: no se avisa de lo que se acaba de ver.
    assert.deepEqual(await llegan(1), []);
    assert.deepEqual(await llegan(3.1), LOS_DOS);
    assert.deepEqual(await llegan(3.2), []);
    assert.deepEqual(await llegan(13.1), LOS_DOS);
    assert.deepEqual(await llegan(14), []);

    // El correo dice cuál y hasta cuándo, y lleva a su ficha dentro de la zona.
    const { rows } = await z.db.pool.query<{ texto: string; ruta: string }>(
      "SELECT texto, ruta FROM avisos WHERE ruta = 'licitaciones/erp-inventado-1' LIMIT 1",
    );
    assert.match(rows[0]!.texto, /«Título de erp-inventado-1», de Ayuntamiento Inventado\.[^]*hora peninsular/);

    // Le amplían el plazo: el aviso siguiente es el del plazo nuevo.
    await licitacion('erp-inventado-1', 40);
    assert.deepEqual(await llegan(18.1), []);
    assert.deepEqual(await llegan(33.1), LOS_DOS);
    // La anulan: no se avisa más y en la lista se ve en qué quedó.
    await licitacion('erp-inventado-1', 40, 'ANUL');
    assert.deepEqual(await llegan(38.1), []);
    const fin = await ver();
    assert.deepEqual(
      fin.guardadas.map((x) => [x.licitacion.ruta, x.situacion, x.avisos.length]),
      [
        ['web-inventada-2', 'abierta', 1],
        ['erp-inventado-1', 'anulada', 0],
      ],
    );

    // Una que se quita deja de avisar.
    await licitacion('otra-inventada-5', 20);
    await marta('PUT', '/licitaciones/otra-inventada-5');
    assert.ok(!rutas(lista(await marta('DELETE', '/licitaciones/otra-inventada-5'))).includes('otra-inventada-5'));
    assert.deepEqual(await llegan(13.1), []);

    // Con el tope lleno se explica, y repetir una que ya estaba sigue valiendo.
    await z.db.pool.query(
      `INSERT INTO licitaciones_guardadas (empresa_id, ruta) SELECT $1, 'relleno-' || n FROM generate_series(1, 198) n`,
      [uno],
    );
    const llena = await marta('PUT', '/licitaciones/otra-inventada-5');
    assert.equal(llena.estado, 409);
    assert.match((llena.cuerpo as { message: string }).message, /200 guardadas/);
    assert.equal((await marta('PUT', '/licitaciones/web-inventada-2')).estado, 200);
  } finally {
    await z.cerrar();
  }
});
