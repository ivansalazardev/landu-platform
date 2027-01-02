import assert from 'node:assert/strict';
import test from 'node:test';
import type { InicioZona } from '@landu/contracts';
import { abrirZona } from './zona-prueba';

const url = process.env.DATABASE_URL;

test(
  'la bienvenida sale una vez por persona y los primeros pasos siguen lo que hace la empresa',
  { skip: !url },
  async (t) => {
    const z = await abrirZona(url!, 'bienvenida');
    t.after(() => z.cerrar());
    type Pide = Awaited<ReturnType<typeof z.acceso>>;
    const inicio = async (p: Pide) => (await p('GET', '/inicio')).cuerpo as InicioZona;
    const pasos = async (p: Pide) => (await inicio(p)).primerosPasos.filter((x) => x.hecho).map((x) => x.que);

    const clienteId = await z.empresa('Cajas Inventadas');
    const ana = await z.acceso(clienteId, 'Ana Gil', 'ana@cajas.test');
    assert.equal((await inicio(ana)).bienvenida, true);
    assert.deepEqual(await pasos(ana), []);

    // Solo se puede decir que sí: nadie se la devuelve a otro ni manda nada raro.
    assert.equal((await ana('PUT', '/ajustes', { bienvenida: false })).estado, 400);
    assert.equal((await ana('PUT', '/ajustes', { bienvenida: true })).estado, 204);
    assert.equal((await inicio(ana)).bienvenida, false);

    await ana('PUT', '/empresa', { sector: 'industria', provincia: 'Bizkaia' });
    assert.deepEqual(await pasos(ana), ['empresa']);
    const idea = {
      envioId: '6f1f4f0e-6f5a-4c5e-9d5c-0d6d2f6a1b11',
      titulo: 'Pedidos a mano',
      descripcion: 'Copiamos los pedidos del correo uno a uno.',
      alcance: '',
      origen: 'zona',
      aceptar: false,
    };
    assert.equal((await ana('POST', '/ideas', idea)).estado, 201);
    assert.deepEqual(await pasos(ana), ['empresa', 'reto']);

    // Un compañero invitado tiene la suya, aunque la empresa ya esté en marcha, y no ve la guía si solo propone.
    await ana('POST', '/personas', { nombre: 'Luis Gil', correo: 'luis@cajas.test', papel: 'equipo' });
    assert.deepEqual((await inicio(ana)).primerosPasos, []);
    const luis = (await z.entrar('luis@cajas.test'))!;
    const suyo = await inicio(luis);
    assert.deepEqual([suyo.bienvenida, suyo.primerosPasos], [true, []]);
    assert.equal((await luis('PUT', '/ajustes', { bienvenida: true })).estado, 204);
    assert.equal((await inicio(luis)).bienvenida, false);

    const equipo = await z.acceso(await z.empresa('Equipo Inventado', 'proveedor'), 'Marta Gil', 'marta@equipo.test');
    const perfil = { ofrece: 'ambos', tipo: 'empresa', provincia: 'Madrid', trabajo: 'ambos', anos: 5 };
    await equipo('PUT', '/perfil', { ...perfil, habilidades: ['ERP'] });
    assert.deepEqual(await pasos(equipo), ['perfil']);
    // Quitar la guía no da por vista la bienvenida, ni al revés.
    assert.equal((await equipo('PUT', '/ajustes', { quitarGuia: true })).estado, 204);
    const sinGuia = await inicio(equipo);
    assert.deepEqual([sinGuia.bienvenida, sinGuia.primerosPasos], [true, []]);

    // Sin correo no hay dónde apuntarlo: sale mientras falten los datos.
    const sinCorreo = await z.acceso(await z.empresa('Otra Inventada'), 'Eva Gil');
    assert.equal((await inicio(sinCorreo)).bienvenida, true);
    await sinCorreo('PUT', '/empresa', { sector: 'salud', provincia: 'Madrid' });
    assert.equal((await inicio(sinCorreo)).bienvenida, false);
    // No está en la lista de personas: con la primera que invita ya hay equipo.
    await sinCorreo('POST', '/personas', { nombre: 'Leo Gil', correo: 'leo@otra.test', papel: 'equipo' });
    assert.deepEqual(await pasos(sinCorreo), ['empresa', 'equipo']);
  },
);
