import assert from 'node:assert/strict';
import test from 'node:test';
import { CONDICIONES_VERSION, type CondicionesZona } from '@landu/contracts';
import { abrirZona } from './zona-prueba';

const url = process.env.DATABASE_URL;
const version = CONDICIONES_VERSION;

test('nadie usa la zona hasta que un responsable acepta las condiciones', { skip: !url }, async () => {
  const z = await abrirZona(url!, 'condiciones');
  try {
    const empresa = await z.empresa('Nora de prueba');
    const ana = await z.acceso(empresa, 'Ana Ruiz', 'ana@nora.example', false);
    const otra = await z.acceso(await z.empresa('Otra de prueba'), 'Eva Gil', 'eva@otra.example', false);
    const ver = async (quien: typeof ana) => (await quien('GET', '/condiciones')).cuerpo as CondicionesZona;

    for (const [metodo, ruta, cuerpo] of [
      ['GET', '/inicio'],
      ['GET', '/pagos'],
      ['GET', '/personas'],
      ['POST', '/ideas', {}],
    ] as const)
      assert.equal((await ana(metodo, ruta, cuerpo)).estado, 428, `${metodo} ${ruta}`);
    assert.deepEqual(await ver(ana), {
      version,
      aceptadas: false,
      empresa: 'Nora de prueba',
      parte: 'cliente',
      persona: 'Ana Ruiz',
      puede: true,
    });

    // Sin sesión, con otra versión o sin decir cuál, no se acepta nada.
    assert.equal((await z.pide('GET', '/zona/condiciones')).estado, 401);
    assert.equal((await z.pide('POST', '/zona/condiciones', {}, { version })).estado, 401);
    assert.equal((await ana('POST', '/condiciones', { version: '2020-01-01' })).estado, 409);
    assert.equal((await ana('POST', '/condiciones', {})).estado, 400);
    assert.equal((await ver(ana)).aceptadas, false);

    await z.llegan();
    assert.equal((await ana('POST', '/condiciones', { version })).estado, 204);
    assert.equal((await ana('GET', '/inicio')).estado, 200);
    const [carta, ...mas] = await z.cartas();
    assert.equal(carta?.para, 'ana@nora.example');
    assert.equal(carta.asunto, 'Has aceptado las condiciones de uso de Landu');
    // La dirección fija de esa versión, no la de las condiciones vigentes.
    for (const t of [carta.texto, carta.html]) assert.match(t ?? '', new RegExp(`/condiciones-aceptadas/${version}`));
    assert.deepEqual(mas, []);
    assert.equal((await otra('GET', '/inicio')).estado, 428, 'cada empresa acepta las suyas');

    // Repetirlo no manda otro correo ni cambia quién fue.
    const jon = await z.acceso(empresa, 'Jon Paz', 'jon@nora.example', false);
    assert.equal((await jon('GET', '/inicio')).estado, 200, 'vale para toda la empresa');
    await z.llegan();
    assert.equal((await jon('POST', '/condiciones', { version })).estado, 204);
    assert.deepEqual(await z.llegan(), []);
    const filas = async () =>
      (
        await z.db.pool.query('SELECT persona, version::text FROM condiciones_aceptadas WHERE empresa_id = $1', [
          empresa,
        ])
      ).rows;
    assert.deepEqual(await filas(), [{ persona: 'Ana Ruiz', version }]);

    // Con una versión nueva hay que volver a aceptar, y queda constancia de las dos. Un empleado no puede hacerlo.
    await ana('POST', '/personas', { nombre: 'Luis Gil', correo: 'luis@nora.example', papel: 'equipo' });
    await z.db.pool.query("UPDATE condiciones_aceptadas SET version = '2020-01-01'");
    const luis = (await z.entrar('luis@nora.example', false))!;
    assert.equal((await luis('GET', '/ideas')).estado, 428);
    assert.equal((await ver(luis)).puede, false);
    assert.equal((await luis('POST', '/condiciones', { version })).estado, 403);
    assert.equal((await ana('POST', '/condiciones', { version })).estado, 204);
    assert.equal((await luis('GET', '/ideas')).estado, 200);
    assert.equal((await filas()).length, 2);
  } finally {
    await z.cerrar();
  }
});
