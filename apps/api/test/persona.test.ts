import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import type { InicioZona, PlataformaPanel, RetoAbierto } from '@landu/contracts';
import { CUALQUIERA, type Idea } from '@landu/core';
import { abrirModelo } from './modelo-prueba';
import { abrirZona } from './zona-prueba';

const PERFIL = {
  ofrece: 'proyectos',
  tipo: 'freelance',
  provincia: 'Bizkaia',
  trabajo: 'ambos',
  anos: 9,
  habilidades: ['Python', 'SQL'],
  casos: [{ problema: 'Copiaban pedidos a mano', solucion: 'Un lector que los pasa al programa' }],
};
const PERSONA = {
  habilidades: ['Python'],
  dedicacion: 'Dos días a la semana',
  caso: 'Llegan 40 pedidos al día en PDF.',
  preguntas: ['¿Qué harías la primera semana?', '¿Qué puede fallar?'],
};
const PROPUESTA = {
  solucion: 'Un lector de pedidos',
  parecido: '',
  condiciones: '',
  cuotaMesCent: 0,
  entregas: [{ titulo: 'Prueba', importeCent: 600_000, vence: '2099-02-01', criterios: ['Lee el 90 %'] }],
};

test('buscar a una persona: prueba, repreguntas de la IA y elección', async (t) => {
  if (!process.env.DATABASE_URL) {
    t.skip('Sin DATABASE_URL');
    return;
  }
  let guion: 'pregunta' | 'falla' | 'divaga' = 'falla';
  const modelo = await abrirModelo(() =>
    guion === 'falla'
      ? { falla: 400 }
      : guion === 'divaga'
        ? { texto: 'Buen candidato, le pondría un 9.' }
        : {
            texto:
              'Aquí van:\n- ¿Qué PDF te dio más guerra?\n2. ¿Lo hiciste con [[1]]?\n3) ¿Cómo mediste el 90 %?\nSuerte.',
          },
  );
  const z = await abrirZona(process.env.DATABASE_URL, 'persona', {
    ANTHROPIC_API_KEY: 'clave-de-mentira',
    ASISTENTE_URL: modelo.url,
  });
  try {
    const nora = await z.empresa('Conservas Ñora S.L.');
    const ana = await z.acceso(nora, 'Ana Real', 'ana@nora.example');
    const marta = await z.acceso(await z.empresa('Marta Freelance', 'proveedor'), 'Marta Lima', 'marta@uno.example');
    const equipo = await z.acceso(await z.empresa('Equipo Dos', 'proveedor'), 'Leo', 'leo@dos.example');
    assert.equal((await marta('PUT', '/perfil', PERFIL)).estado, 204);
    assert.equal((await equipo('PUT', '/perfil', { ...PERFIL, tipo: 'empresa' })).estado, 204);
    const corto = { ...PERFIL, casos: [{ problema: 'x', solucion: 'y' }] };
    assert.equal((await marta('PUT', '/perfil', corto)).estado, 400);

    // El responsable elige la tercera vía. Sin preguntas o sin decir qué tiene que saber, no se manda.
    const nueva = {
      titulo: 'Pedidos copiados a mano',
      descripcion: 'Cada día copiamos a mano unos 40 pedidos que llegan por correo.',
      alcance: '',
      origen: 'zona',
      aceptar: true,
      envioId: randomUUID(),
    };
    const idea = (await ana('POST', '/ideas', nueva)).cuerpo as Idea;
    const busca = (persona: object) =>
      ana('POST', `/ideas/${idea.id}/acciones`, {
        version: idea.version,
        accion: {
          tipo: 'buscar',
          busqueda: {
            persona,
            criterios: { ...CUALQUIERA, tipo: 'empresa' },
            paraTodos: true,
            invitados: [],
            sector: '',
            provincia: '',
            presupuesto: '',
            requisitos: '',
            proponerAntes: '2098-12-01',
          },
        },
      });
    assert.equal((await busca({ ...PERSONA, preguntas: [] })).estado, 400);
    assert.equal((await busca({ ...PERSONA, habilidades: [] })).estado, 400);
    const enviada = (await busca(PERSONA)).cuerpo as Idea;
    assert.deepEqual([enviada.busqueda!.persona, enviada.busqueda!.criterios.tipo], [PERSONA, 'freelance']);

    const e = ((await z.landu('')) as PlataformaPanel).entrantes[0]!;
    const ficha = {
      titulo: nueva.titulo,
      descripcion: nueva.descripcion,
      ...{ alcance: '', sector: '', zona: '', presupuesto: '', requisitos: '', persona: e.busqueda!.persona },
    };
    const alta = { entranteId: e.id, clienteId: nora, clienteNuevo: '', paraTodos: true, proponerAntes: '2098-12-01' };
    const conNombre = { ...ficha, persona: { ...PERSONA, caso: 'En Conservas Ñora hay dos líneas' } };
    await assert.rejects(() => z.landu('/retos', { ...alta, ficha: conNombre }), /quién es el cliente/);
    const { id } = (await z.landu('/retos', { ...alta, ficha })) as { id: string };
    // Corregir la ficha no quita la prueba, y olvidarla en la petición es un error.
    const enBorrador = ((await z.landu('')) as PlataformaPanel).retos[0]!;
    const edita = (f: object) =>
      z.landu(`/retos/${id}/acciones`, {
        ...{ tipo: 'editar', version: enBorrador.version, ficha: f, criterios: enBorrador.criterios, paraTodos: true },
      });
    await assert.rejects(() => edita({ ...ficha, persona: undefined }));
    await edita({ ...ficha, zona: 'Norte' });
    const { version } = ((await ana('GET', `/retos/${id}`)).cuerpo as RetoAbierto).reto;
    const actua = (quien: typeof ana, accion: object) => quien('POST', `/retos/${id}/acciones`, accion);
    assert.equal((await actua(ana, { tipo: 'publicar', version })).estado, 200);
    assert.equal((await equipo('GET', `/retos/${id}`)).estado, 404, 'no es una persona');

    // La IA pregunta por lo contestado. Si falla o contesta otra cosa, se puede seguir sin ella.
    const habla = async (quien: typeof ana, respuestas: string[]) => {
      const r = await quien('POST', `/retos/${id}/entrevista`, { respuestas });
      return { estado: r.estado, preguntas: (r.cuerpo as RetoAbierto).reto?.candidaturas[0]?.repreguntas ?? null };
    };
    const respuestas = ['Mirar veinte pedidos de Marta Lima, marta@uno.example', 'El formato de cada cliente'];
    assert.equal((await habla(marta, ['Solo una'])).estado, 409);
    assert.equal((await habla(equipo, respuestas)).estado, 404);
    assert.equal((await habla(ana, respuestas)).estado, 409);
    assert.equal((await z.pide('POST', `/zona/retos/${id}/entrevista`, {}, { respuestas })).estado, 401);
    assert.equal(modelo.recibidos.length, 0);
    assert.deepEqual(await habla(marta, respuestas), { estado: 200, preguntas: null });
    guion = 'divaga';
    assert.deepEqual(await habla(marta, respuestas), { estado: 200, preguntas: null }, 'una nota no es una pregunta');
    guion = 'pregunta';
    const hechas = (await habla(marta, respuestas)).preguntas!;
    // La que nombra a alguien se quita: la leerá el cliente.
    assert.deepEqual(hechas, ['¿Qué PDF te dio más guerra?', '¿Cómo mediste el 90 %?']);
    const recibido = JSON.stringify(modelo.recibidos.at(-1));
    assert.match(recibido, /40 pedidos/);
    assert.doesNotMatch(recibido, /Lima|marta@|Ñora|"tools"|tool_choice/);
    const llamadas = modelo.recibidos.length;
    assert.deepEqual((await habla(marta, respuestas)).preguntas, hechas, 'ya no cambian');
    assert.equal(modelo.recibidos.length, llamadas);

    // Nadie se salta la prueba ni se inventa las preguntas.
    const propone = (mas: object) => actua(marta, { tipo: 'proponer', propuesta: PROPUESTA, ...mas });
    assert.equal((await propone({})).estado, 409);
    assert.equal((await propone({ respuestas })).estado, 409, 'faltan las de la IA');
    assert.equal((await actua(marta, { tipo: 'repreguntar', preguntas: [] })).estado, 400);
    assert.equal((await propone({ respuestas: [...respuestas, 'El torcido', 'A mano'] })).estado, 200);

    // Landu la lee entera y el cliente ve lo mismo, sin saber quién es ni qué se le ha repreguntado aparte.
    const enMesa = ((await z.landu('')) as PlataformaPanel).retos[0]!.candidaturas[0]!;
    assert.equal(enMesa.propuestas[0]!.candidato!.respuestas.length, 4);
    await marta('PUT', '/perfil', { ...PERFIL, casos: [], anos: 1 });
    await z.landu(`/retos/${id}/acciones`, {
      ...{ tipo: 'evaluar', candidaturaId: enMesa.id, vuelta: 1, resultado: 'presentada', motivo: '' },
    });
    const visto = ((await ana('GET', `/retos/${id}`)).cuerpo as RetoAbierto).reto.candidaturas[0]!;
    assert.equal(visto.proveedor.nombre, 'Proveedor A');
    const { candidato } = visto.propuestas[0]!;
    assert.deepEqual([candidato!.anos, candidato!.casos], [9, PERFIL.casos], 'lo que revisó Landu, no lo de ahora');
    assert.deepEqual(
      candidato!.respuestas.map((x) => x.ia),
      [false, false, true, true],
    );
    // Al asistente del cliente no le llega nada de los candidatos.
    modelo.recibidos.length = 0;
    await ana('POST', '/asistente', { pantalla: `retos/${id}`, mensajes: [{ de: 'yo', texto: '¿A quién elijo?' }] });
    assert.doesNotMatch(JSON.stringify(modelo.recibidos), /torcido|formato de cada cliente/);

    // Con la versión anterior del servicio, un perfil se guarda sin casos. Al volver, no se rompe nada.
    await z.db.pool.query("UPDATE empresas SET perfil = perfil - 'habilidades' - 'casos'");
    await z.db.pool.query("UPDATE propuestas SET datos = datos - 'candidato'");
    assert.deepEqual(((await marta('GET', '/inicio')).cuerpo as InicioZona).yo.perfil!.casos, []);
    const alVolver = (await z.landu('')) as PlataformaPanel;
    assert.deepEqual(alVolver.empresas.find((x) => x.nombre === 'Marta Freelance')!.perfil!.habilidades, []);
    assert.equal(alVolver.retos[0]!.candidaturas[0]!.propuestas[0]!.candidato, null);

    const elige = { tipo: 'elegir', candidaturaId: enMesa.id, vuelta: 1 };
    assert.equal((await actua(ana, elige)).estado, 200);
  } finally {
    await z.cerrar();
    await modelo.cerrar();
  }
});
