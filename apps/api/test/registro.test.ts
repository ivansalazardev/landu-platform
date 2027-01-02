import assert from 'node:assert/strict';
import test from 'node:test';
import type { InicioZona, PlataformaPanel } from '@landu/contracts';
import { RetosConfigSchema } from '../src/retos/config';
import { REGISTROS_AL_DIA, REGISTROS_EN_TOTAL } from '../src/zona/registro.service';
import { abrirZona } from './zona-prueba';

const url = process.env.DATABASE_URL;
const PERFIL = { ofrece: 'ambos', tipo: 'empresa', provincia: 'Madrid', trabajo: 'ambos', anos: 5, habilidades: [] };
const FICHA = {
  titulo: 'Lectura de pedidos',
  descripcion: 'Se copian a mano 40 pedidos al día desde correos.',
  ...{ alcance: '', sector: 'Alimentación', zona: '', presupuesto: '' },
};
type Zona = Awaited<ReturnType<typeof abrirZona>>;
const registrar = async (z: Zona, datos: object) => (await z.pide('POST', '/zona/registro', {}, datos)).estado;
const cuantas = async (z: Zona, tabla: string) =>
  (await z.db.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${tabla}`)).rows[0]!.n;

test('el registro solo se abre con «true»', () => {
  const con = (REGISTRO_ABIERTO?: string) =>
    RetosConfigSchema.parse({ DATABASE_URL: 'x', CORS_ORIGIN: 'https://web.test', REGISTRO_ABIERTO }).REGISTRO_ABIERTO;
  assert.deepEqual([con(), con(''), con('1'), con('false'), con('true')], [false, false, false, false, true]);
});

test('cerrado, nadie se registra', { skip: !url }, async (t) => {
  const z = await abrirZona(url!, 'registro_cerrado');
  t.after(() => z.cerrar());
  assert.deepEqual((await z.pide('GET', '/zona/registro/abierto')).cuerpo, { abierto: false });
  const ana = { parte: 'cliente', empresa: 'Cajas Inventadas', persona: 'Ana Gil', correo: 'ana@cajas.test' };
  assert.equal(await registrar(z, ana), 404);
  assert.equal(await cuantas(z, 'registros'), 0);
});

test('registrarse: del formulario a la zona sin que intervenga Landu', { skip: !url }, async (t) => {
  const z = await abrirZona(url!, 'registro', { REGISTRO_ABIERTO: 'true' });
  t.after(() => z.cerrar());
  assert.deepEqual((await z.pide('GET', '/zona/registro/abierto')).cuerpo, { abierto: true });
  const ana = { parte: 'cliente', empresa: 'Cajas Inventadas', persona: 'Ana Gil', correo: 'Ana@cajas.test' };

  await t.test('rechaza lo que falta', async () => {
    for (const mal of [{ parte: 'landu' }, { empresa: ' ' }, { persona: '' }, { correo: 'ana' }])
      assert.equal(await registrar(z, { ...ana, ...mal }), 400);
  });

  await t.test('sin abrir el enlace no hay empresa, y el correo no repite lo escrito', async () => {
    const antes = await cuantas(z, 'empresas');
    assert.equal(await registrar(z, { ...ana, empresa: 'Entra en premio.test', persona: 'Gana 500 euros' }), 204);
    const carta = await z.carta('ana@cajas.test');
    assert.match(carta!.texto, /entrar#[\w-]{43}/);
    assert.doesNotMatch(`${carta!.asunto}${carta!.texto}${carta!.html}`, /premio|Gana|500/);
    assert.equal(await cuantas(z, 'empresas'), antes);
  });

  await t.test('el cliente entra, es responsable y puede empezar', async () => {
    assert.equal(await registrar(z, ana), 204);
    const enlace = z.enlaceDe((await z.carta('ana@cajas.test'))!);
    const yo = await z.entrarCon(enlace);
    const inicio = (await yo('GET', '/inicio')).cuerpo as InicioZona;
    assert.deepEqual(
      [inicio.yo.empresa, inicio.yo.persona, inicio.yo.papel, inicio.yo.enRevision, inicio.bienvenida],
      ['Cajas Inventadas', 'Ana Gil', 'responsable', true, true],
    );
    // Hasta que Landu la mire, ni manda correos con el nombre que ha elegido ni se queda con un dominio.
    const leo = { nombre: 'Leo Gil', correo: 'leo@otra.test', papel: 'equipo' };
    assert.equal((await yo('POST', '/personas', leo)).estado, 409);
    assert.equal((await yo('PUT', '/dominio', { activo: true })).estado, 409);
    const panel = (await z.landu('')) as PlataformaPanel;
    assert.deepEqual(panel.empresas[0]!.personas, ['Ana Gil']);
    await z.landu(`/altas/${panel.solicitudes[0]!.id}`, { acepta: true });
    assert.deepEqual(await z.llegan(), ['ana@cajas.test: Ya puedes invitar a tu equipo']);
    assert.ok((await yo('POST', '/personas', leo)).estado < 300);
    // Una vez, y lo que otro hubiera escrito con su correo ya no vale.
    assert.equal((await z.pide('POST', '/zona/entrar', {}, { enlace })).estado, 401);
    assert.equal(await cuantas(z, 'registros WHERE confirmado_at IS NULL'), 0);
    // Confirmar no deja sitio para abrir más cuentas: siguen contando para el tope del día.
    assert.equal(await cuantas(z, 'registros'), 2);
  });

  await t.test('una invitación sin contestar no impide tener cuenta propia', async () => {
    assert.equal(await registrar(z, { ...ana, parte: 'proveedor', empresa: 'Leo Solo', correo: 'leo@otra.test' }), 204);
    const carta = await z.carta('leo@otra.test');
    assert.match(carta!.asunto, /Confirma tu correo/);
    const leo = await z.entrarCon(z.enlaceDe(carta!));
    assert.equal(((await leo('GET', '/inicio')).cuerpo as InicioZona).yo.empresa, 'Leo Solo');
  });

  await t.test('a quien ya tiene cuenta le llega su enlace de siempre, no otra empresa', async () => {
    await z.carta('');
    await z.db.pool.query("UPDATE avisos SET creado_at = creado_at - interval '1 hour'");
    const antes = await cuantas(z, 'empresas');
    assert.equal(await registrar(z, { ...ana, empresa: 'Otra' }), 204);
    const carta = await z.carta('ana@cajas.test');
    assert.equal(carta!.asunto, 'Tu enlace para entrar en Landu');
    await z.entrarCon(z.enlaceDe(carta!));
    assert.equal(await cuantas(z, 'empresas'), antes);
  });

  await t.test('a quien trabaja en una empresa que comparte su dominio, le llega el de su empresa', async () => {
    await z.db.pool.query("UPDATE empresas SET dominio = 'cajas.test' WHERE nombre = 'Cajas Inventadas'");
    assert.equal(await registrar(z, { ...ana, persona: 'Leo Gil', correo: 'leo@cajas.test' }), 204);
    const leo = await z.entrarCon(z.enlaceDe((await z.carta('leo@cajas.test'))!));
    const { yo } = (await leo('GET', '/inicio')).cuerpo as InicioZona;
    assert.deepEqual([yo.empresa, yo.papel], ['Cajas Inventadas', 'equipo']);
  });

  await t.test('no llena el buzón de nadie, tampoco a la vez ni con «+algo»', async () => {
    const r = (i: number) => registrar(z, { ...ana, correo: `eva${i ? `+${i}` : ''}@buzon.test` });
    assert.deepEqual(new Set(await Promise.all([0, 1, 2, 3, 4, 5].map(r))), new Set([204]));
    assert.equal(await cuantas(z, "registros WHERE correo LIKE 'eva%'"), REGISTROS_AL_DIA);
  });

  await t.test('un enlace caducado no vale y lo olvidado se borra', async () => {
    assert.equal(await registrar(z, { ...ana, correo: 'ivo@tarde.test' }), 204);
    const enlace = z.enlaceDe((await z.carta('ivo@tarde.test'))!);
    // Pide otro donde se lo ofrece la página de entrar.
    await z.db.pool.query('UPDATE registros SET caduca_at = now()');
    assert.equal((await z.pide('POST', '/zona/entrar', {}, { enlace })).estado, 401);
    assert.equal((await z.pide('POST', '/zona/pedir-enlace', {}, { correo: 'ivo@tarde.test' })).estado, 204);
    assert.match((await z.carta('ivo@tarde.test'))!.asunto, /Confirma tu correo/);
    await z.db.pool.query("UPDATE registros SET caduca_at = now(), creado_at = now() - interval '31 days'");
    assert.equal(await registrar(z, { ...ana, correo: 'nora@nueva.test' }), 204);
    // Solo queda el de hoy.
    await z.registro.limpiar();
    assert.equal(await cuantas(z, 'registros'), 1);
  });

  await t.test('al llenarse el día, lo dice y avisa a Landu una vez', async () => {
    await z.db.pool.query(
      `INSERT INTO registros (parte, empresa, persona, correo)
       SELECT 'cliente', 'X', 'X', 'x' || n || '@lleno.test' FROM generate_series(1, $1::int) n`,
      [REGISTROS_EN_TOTAL],
    );
    for (const n of [1, 2]) assert.equal(await registrar(z, { ...ana, correo: `tarde${n}@x.test` }), 503);
    assert.equal(await cuantas(z, "avisos WHERE asunto LIKE 'El registro ha llegado%'"), 1);
  });
});

test('un proveedor registrado no ve retos hasta que Landu lo admite', { skip: !url }, async (t) => {
  const z = await abrirZona(url!, 'registro_proveedor', { REGISTRO_ABIERTO: 'true' });
  t.after(() => z.cerrar());
  const entra = async (empresa: string, correo: string) => {
    assert.equal(await registrar(z, { parte: 'proveedor', empresa, persona: 'Marta Gil', correo }), 204);
    return z.entrarCon(z.enlaceDe((await z.carta(correo))!));
  };
  const marta = await entra('Equipo Inventado', 'marta@equipo.test');
  const malo = await entra('Rechazado Inventado', 'pau@rechazado.test');
  assert.equal((await marta('PUT', '/perfil', PERFIL)).estado, 204);

  const clienteId = await z.empresa('Hornos Inventados');
  const ana = await z.acceso(clienteId, 'Ana Gil', 'ana@hornos.test');
  const { id: retoId } = (await z.landu('/retos', {
    ...{ entranteId: null, clienteId, clienteNuevo: '', ficha: FICHA, paraTodos: true, proponerAntes: '2098-12-01' },
  })) as { id: string };
  await z.llegan();
  assert.equal((await ana('POST', `/retos/${retoId}/acciones`, { tipo: 'publicar', version: 0 })).estado, 200);

  // Solo sabe que hay uno. Ni la lista, ni la ficha por su dirección, ni un aviso, ni proponer.
  let inicio = (await marta('GET', '/inicio')).cuerpo as InicioZona;
  assert.deepEqual([inicio.yo.enRevision, inicio.retos, inicio.retosEnEspera], [true, [], 1]);
  assert.equal((await marta('GET', `/retos/${retoId}`)).estado, 404);
  assert.equal((await marta('POST', `/retos/${retoId}/acciones`, { tipo: 'rechazar', motivo: 'No' })).estado, 404);
  assert.deepEqual(
    (await z.llegan()).filter((a) => a.startsWith('marta')),
    [],
  );

  // Landu los tiene en su lista y no los ofrece para proyectos ni invitaciones.
  const panel = (await z.landu('')) as PlataformaPanel;
  assert.deepEqual(
    panel.empresas.map((e) => e.nombre),
    ['Hornos Inventados'],
  );
  assert.deepEqual(
    panel.solicitudes.map((s) => [s.empresa, s.correo, s.registrada, s.perfil?.provincia ?? null]),
    [
      ['Equipo Inventado', 'marta@equipo.test', true, 'Madrid'],
      ['Rechazado Inventado', 'pau@rechazado.test', true, null],
    ],
  );
  await z.landu(`/altas/${panel.solicitudes[0]!.id}`, { acepta: true });
  await z.landu(`/altas/${panel.solicitudes[1]!.id}`, { acepta: false });
  assert.deepEqual(((await z.landu('')) as PlataformaPanel).solicitudes, []);

  assert.deepEqual(await z.llegan(), ['marta@equipo.test: Ya puedes ver los retos']);
  inicio = (await marta('GET', '/inicio')).cuerpo as InicioZona;
  assert.deepEqual([inicio.yo.enRevision, inicio.retos.length, inicio.retosEnEspera], [false, 1, 0]);
  assert.equal((await marta('GET', `/retos/${retoId}`)).estado, 200);
  assert.equal((await malo('GET', '/inicio')).estado, 401);
  assert.equal(await z.entrar('pau@rechazado.test'), null);
  // Rechazado, no vuelve a entrar rellenando otra vez el formulario.
  const pau = { parte: 'proveedor', empresa: 'Otra vez', persona: 'Pau Gil', correo: 'pau@rechazado.test' };
  assert.equal(await registrar(z, pau), 204);
  assert.equal(await z.carta('pau@rechazado.test'), undefined);
});
