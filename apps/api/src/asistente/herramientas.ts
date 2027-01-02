import { HttpException } from '@nestjs/common';
import {
  DOCUMENTOS_A_LA_VEZ,
  extension,
  SE_LEEN,
  TextoIdeaSchema,
  type Borrador,
  type ProyectoZona,
  type RetoAbierto,
  type TextoLeido,
  type Yo,
} from '@landu/contracts';
import {
  accionesIdea,
  otraParte,
  primerAnoCent,
  resumir,
  resumirReto,
  TIPOS_INCIDENCIA,
  totalCent,
  type Idea,
  type Pago,
  type Parte,
  type ResumenLicitacion,
  type Tapador,
} from '@landu/core';
import { z } from 'zod';
import type { Herramienta } from './modelo';

/** De dónde salen los datos: los mismos métodos que usan las pantallas, con los permisos de la persona. */
export interface Fuentes {
  reto(id: string): Promise<RetoAbierto>;
  proyecto(id: string): Promise<ProyectoZona>;
  pagos(): Promise<Pago[]>;
  licitaciones(): Promise<ResumenLicitacion[]>;
  idea(id: string): Promise<Idea>;
  /** El texto de un archivo de una idea. `null` si es de los que no tienen. */
  documento(id: string): Promise<TextoLeido | null>;
}

const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export const euros = (cent: number) => formato.format(cent / 100);
const llano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

/** Cambia todos los textos de un dato, por dentro. Los identificadores no se tocan. */
export function enTextos<T>(dato: T, cambia: (t: string) => string): T {
  if (typeof dato === 'string') return (UUID.test(dato) ? dato : cambia(dato)) as T;
  if (Array.isArray(dato)) return dato.map((x) => enTextos(x as unknown, cambia)) as T;
  if (dato && typeof dato === 'object')
    return Object.fromEntries(Object.entries(dato).map(([k, v]) => [k, enTextos(v as unknown, cambia)])) as T;
  return dato;
}

const id = z.string().uuid();
const texto = (max: number) => z.string().trim().min(1).max(max);
const ENTRADAS = {
  ver_reto: z.object({ id }),
  ver_proyecto: z.object({ id }),
  ver_pagos: z.object({}),
  buscar_licitaciones: z.object({ palabras: z.array(z.string().trim().min(2).max(60)).max(8) }),
  preparar_propuesta: z.object({
    reto_id: id,
    solucion: texto(6000),
    parecido: z.string().trim().max(3000).default(''),
    condiciones: z.string().trim().max(3000).default(''),
    entregas: z
      .array(z.object({ titulo: texto(160), criterios: z.array(texto(300)).min(1).max(20) }))
      .min(1)
      .max(20),
  }),
  preparar_mensaje: z.object({
    donde: z.enum(['reto', 'proyecto']),
    id,
    propuesta_id: id.nullish(),
    texto: texto(4000),
  }),
  preparar_incidencia: z.object({
    proyecto_id: id,
    entrega_id: id.nullish(),
    motivo: z.enum(TIPOS_INCIDENCIA),
    urgente: z.boolean(),
    texto: texto(4000),
    corrige: z.boolean().default(false),
  }),
  ver_idea: z.object({ id }),
  leer_archivo: z.object({ id }),
  preparar_reto: TextoIdeaSchema.extend({
    alcance: TextoIdeaSchema.shape.alcance.default(''),
    preguntas: z.array(texto(160)).max(3).default([]),
    idea_id: id.nullish(),
    corrige: z.boolean().default(false),
  }),
};
type Nombre = keyof typeof ENTRADAS;

const cadena = (description: string) => ({ type: 'string', description });
const objeto = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({
  type: 'object' as const,
  properties,
  required,
  additionalProperties: false,
});
const CORRIGE = {
  type: 'boolean',
  description: 'true si cambia el que acabas de dejar en esta misma respuesta; si es otro distinto, no lo pongas',
};
const TODAS: Record<Nombre, Herramienta & { para?: Parte }> = {
  ver_reto: {
    name: 'ver_reto',
    description:
      'La ficha de un reto y, según quien pregunte, las propuestas que puede comparar o la suya con lo que ha dicho Landu. Úsala antes de hablar del contenido de un reto.',
    input_schema: objeto({ id: cadena('Identificador del reto') }),
  },
  ver_proyecto: {
    name: 'ver_proyecto',
    description:
      'Un proyecto en marcha o terminado: acuerdo, entregas con sus condiciones y fechas, incidencias y lo que falta. No incluye los mensajes.',
    input_schema: objeto({ id: cadena('Identificador del proyecto') }),
  },
  ver_pagos: {
    name: 'ver_pagos',
    description:
      'El importe de cada entrega de todos sus proyectos: las pendientes de aprobar, por fecha, y las ya aprobadas. No dice si están pagadas.',
    input_schema: objeto({}),
  },
  buscar_licitaciones: {
    name: 'buscar_licitaciones',
    description:
      'Busca en las licitaciones públicas de tecnología que admiten ofertas hoy. Devuelve las que contienen alguna de las palabras, primero las que contienen más.',
    input_schema: objeto({
      palabras: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Palabras sueltas, también con sinónimos o provincias: «datos», «Bizkaia». Vacía para ver las próximas.',
      },
    }),
    para: 'proveedor',
  },
  preparar_propuesta: {
    name: 'preparar_propuesta',
    description:
      'Deja rellena la propuesta para un reto, a falta de importes y fechas. No la envía: la persona la revisa, la completa y la envía.',
    input_schema: objeto(
      {
        reto_id: cadena('Identificador del reto'),
        solucion: cadena('Qué harían y cómo quedaría resuelto'),
        parecido: cadena('Un trabajo parecido, solo si lo ha contado la persona'),
        condiciones: cadena('Soporte, garantía, de quién es lo que se haga'),
        entregas: {
          type: 'array',
          items: objeto({
            titulo: cadena('Nombre corto de la entrega'),
            criterios: {
              type: 'array',
              items: { type: 'string' },
              description: 'Condiciones que se pueden comprobar para darla por buena',
            },
          }),
        },
      },
      ['reto_id', 'solucion', 'entregas'],
    ),
    para: 'proveedor',
  },
  preparar_mensaje: {
    name: 'preparar_mensaje',
    description:
      'Deja escrito un mensaje en un reto o en un proyecto. No lo envía. En un reto, el proveedor pregunta al cliente; el cliente escribe a Landu o, con propuesta_id, a quien hizo esa propuesta. En un reto Landu lo lee antes de pasarlo y no puede decir quién es el cliente.',
    input_schema: objeto(
      {
        donde: { type: 'string', enum: ['reto', 'proyecto'] },
        id: cadena('Identificador del reto o del proyecto'),
        propuesta_id: cadena('Solo para un cliente que escribe a quien hizo una propuesta: el id de esa propuesta'),
        texto: cadena('El mensaje, listo para enviar'),
      },
      ['donde', 'id', 'texto'],
    ),
  },
  preparar_incidencia: {
    name: 'preparar_incidencia',
    description: 'Deja escrita una incidencia de un proyecto. No la abre: la persona la revisa y la envía.',
    input_schema: objeto(
      {
        proyecto_id: cadena('Identificador del proyecto'),
        entrega_id: cadena('La entrega afectada, si es una en concreto'),
        motivo: { type: 'string', enum: [...TIPOS_INCIDENCIA] },
        urgente: { type: 'boolean', description: 'Solo si el trabajo está parado' },
        texto: cadena('Qué ha pasado, desde cuándo y qué hace falta'),
        corrige: CORRIGE,
      },
      ['proyecto_id', 'motivo', 'urgente', 'texto'],
    ),
  },
  ver_idea: {
    name: 'ver_idea',
    description:
      'Una idea que ha propuesto alguien de la empresa y lo que se ha decidido sobre ella. Úsala antes de mejorarla.',
    input_schema: objeto({ id: cadena('Identificador de la idea') }),
    para: 'cliente',
  },
  leer_archivo: {
    name: 'leer_archivo',
    description:
      'El texto de un documento adjunto a una idea. De las tablas da las primeras filas. No sirve para fotos, vídeos ni audios.',
    input_schema: objeto({ id: cadena('Identificador del archivo, de los que da ver_idea') }),
    para: 'cliente',
  },
  preparar_reto: {
    name: 'preparar_reto',
    description:
      'Deja escrito un reto nuevo, o una versión mejor de una idea que ya existe. No lo envía: la persona lo revisa y decide.',
    input_schema: objeto(
      {
        titulo: cadena('El problema, en menos de diez palabras'),
        descripcion: cadena(
          'En primera persona del plural: qué pasa hoy, cada cuánto, qué cuesta y qué se espera. De dos a cinco frases',
        ),
        alcance: cadena('Herramientas, volúmenes y límites que ha contado. Vacío si no ha dicho nada'),
        preguntas: {
          type: 'array',
          items: { type: 'string' },
          description: 'Hasta tres datos cortos que ayudarían a un proveedor y faltan: «Cuántos pedidos al mes»',
        },
        idea_id: cadena('Solo si mejora una idea que ya existe: su identificador'),
        corrige: CORRIGE,
      },
      ['titulo', 'descripcion'],
    ),
    para: 'cliente',
  },
};
/** Siempre en el mismo orden: si cambia, la caché no sirve. */
export const herramientasDe = ({ parte, papel }: Pick<Yo, 'parte' | 'papel'>): Herramienta[] =>
  Object.values(TODAS)
    .filter((h) => !h.para || h.para === parte)
    // Quien solo propone ideas no llega a los retos ni a los proyectos de su empresa.
    .filter((h) => papel === 'responsable' || ['preparar_reto', 'ver_idea', 'leer_archivo'].includes(h.name))
    .map(({ para: _, ...h }) => h);

function verReto(z: RetoAbierto, parte: Parte) {
  const { reto: r } = z;
  return {
    id: r.id,
    titulo: r.titulo,
    situacion: resumirReto(r, parte, new Date()).situacion,
    queSeQuiereResolver: r.descripcion,
    loQueConvieneSaber: r.alcance,
    sector: r.sector,
    zona: r.zona,
    presupuesto: r.presupuesto,
    requisitos: r.requisitos,
    aQuienLlega: { ...r.criterios, soloInvitados: !r.paraTodos },
    propuestasHasta: r.proponerAntes,
    ...(parte === 'proveedor' ? { puedeProponer: z.puedeProponer, clienteTopLandu: z.clienteTop } : {}),
    ...(r.persona
      ? {
          buscaUnaPersona: {
            queTieneQueSaberHacer: r.persona.habilidades,
            dedicacion: r.persona.dedicacion,
            llevaPrueba: true,
          },
        }
      : {}),
    // Entre personas no compara la IA: de quien se presenta no se le cuenta nada.
    propuestas: (r.persona && parte === 'cliente' ? [] : r.candidaturas).flatMap((c) => {
      const p = c.propuestas.at(-1);
      if (!p) return [];
      return [
        {
          id: c.id,
          de: parte === 'proveedor' ? 'la suya' : c.proveedor.nombre,
          ...(parte === 'cliente' ? { topLandu: z.proveedoresTop.includes(c.id) } : {}),
          solucion: p.solucion,
          trabajoParecido: p.parecido,
          condiciones: p.condiciones,
          entregas: p.entregas.map((e) => ({ ...e, importeCent: undefined, importe: euros(e.importeCent) })),
          totalEntregas: euros(totalCent(p)),
          cuotaAlMes: euros(p.cuotaMesCent),
          totalPrimerAno: euros(primerAnoCent(p)),
          ...(parte === 'proveedor' && p.evaluacion
            ? { landuDice: { resultado: p.evaluacion.resultado, motivo: p.evaluacion.motivo } }
            : {}),
        },
      ];
    }),
  };
}

function verProyecto(z: ProyectoZona, parte: Parte) {
  const { proyecto: p } = z;
  return {
    ...resumir(p, parte, new Date()),
    aprobadoCent: undefined,
    totalCent: undefined,
    resumen: p.resumen,
    condiciones: p.condiciones,
    aceptadoPor: { cliente: p.firmas.cliente !== null, proveedor: p.firmas.proveedor !== null },
    entregas: p.entregas.map((e) => {
      const ultimo = e.envios.at(-1);
      return {
        id: e.id,
        titulo: e.titulo,
        importe: euros(e.importeCent),
        fechaAcordada: e.vence,
        estado: e.estado,
        condiciones: e.criterios,
        ...(ultimo
          ? {
              ultimoEnvio: {
                enviado: ultimo.enviadoAt,
                loQueDiceElProveedorDeCadaCondicion: ultimo.evidencias,
                revisarAntesDe: ultimo.revisarAntes,
                cambiosPedidos: ultimo.motivo,
              },
            }
          : {}),
      };
    }),
    incidencias: p.incidencias.map((i) => ({
      motivo: i.tipo,
      laAbrio: i.de,
      entregaId: i.entregaId,
      urgente: i.urgente,
      estado: i.estado,
      abierta: i.abiertaAt,
      contestarAntesDe: i.responderAntes,
      salidaQuePropusoLandu: i.medida,
    })),
    cancelacion: p.cancelacion && { laPidio: p.cancelacion.de, motivo: p.cancelacion.motivo },
    pendiente: z.tareas.map((t) => ({ que: t.que, leTocaA: t.para, antesDe: t.antesDe })),
  };
}

function buscar(lista: ResumenLicitacion[], palabras: string[]) {
  // Las cortas, enteras: «IA» no es «licencias».
  const buscadas = palabras.map(llano).map((p) => {
    const literal = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(p.length > 4 ? literal : `(?<![a-z\\d])${literal}(?![a-z\\d])`);
  });
  const con = lista
    .map((l) => {
      const todo = llano([l.titulo, l.organismo, l.zona, l.tecnologia, l.encaja].join(' '));
      return { l, aciertos: buscadas.filter((b) => b.test(todo)).length };
    })
    .filter((x) => !buscadas.length || x.aciertos)
    // `sort` no mueve los empates: siguen por fecha de cierre.
    .sort((a, b) => b.aciertos - a.aciertos);
  return {
    encontradas: con.length,
    primeras: con.slice(0, 8).map(({ l }) => ({
      titulo: l.titulo,
      organismo: l.organismo,
      zona: l.zona,
      importe: l.importe === null ? 'sin publicar' : `${formato.format(l.importe)} sin IVA`,
      cierra: l.cierra,
      enlace: `/licitaciones/${l.ruta}`,
    })),
  };
}

export class NoSePuede extends Error {}

/** Usa las herramientas en nombre de una persona y junta los borradores que deja preparados. */
export function caja(yo: Yo, fuentes: Fuentes, tapador: Tapador) {
  const borradores: Borrador[] = [];
  let leidos = 0;
  const permitidas = new Set(herramientasDe(yo).map((h) => h.name));

  /** `cambia`: ocupa el sitio del último igual. Si no, es otro más: se pueden contar dos retos a la vez. */
  const deja = (b: Borrador, cambia: boolean) => {
    const sitio = (x: Borrador) =>
      [
        x.tipo,
        'retoId' in x && x.retoId,
        'proyectoId' in x && x.proyectoId,
        'candidaturaId' in x && x.candidaturaId,
        'idea' in x && x.idea?.id,
      ].join();
    const antes = borradores.map(sitio).lastIndexOf(sitio(b));
    if (cambia && antes >= 0) borradores.splice(antes, 1);
    if (borradores.length > 2) throw new NoSePuede('Ya hay tres borradores. Deja que la persona los envíe primero.');
    borradores.push(b);
    return {
      preparado: true,
      aviso: 'La persona lo ve debajo de tu respuesta. No está enviado: no lo repitas entero.',
    };
  };

  const HACER: { [N in Nombre]: (e: z.output<(typeof ENTRADAS)[N]>) => Promise<object> } = {
    ver_reto: async (e) => verReto(await fuentes.reto(e.id), yo.parte),
    ver_proyecto: async (e) => verProyecto(await fuentes.proyecto(e.id), yo.parte),
    ver_pagos: async () =>
      (await fuentes.pagos()).map((p) => ({
        proyecto: p.proyecto,
        proyectoId: p.proyectoId,
        con: p.con,
        entrega: p.entrega,
        importe: euros(p.importeCent),
        fechaAcordada: p.vence,
        estado: p.estado,
        aprobadoEl: p.autorizadoAt,
      })),
    buscar_licitaciones: async (e) => buscar(await fuentes.licitaciones(), e.palabras),
    preparar_propuesta: async (e) => {
      const z = await fuentes.reto(e.reto_id);
      if (!z.puedeProponer) throw new NoSePuede('Este reto ya no admite una propuesta suya.');
      const { reto_id: retoId, ...propuesta } = e;
      return deja({ tipo: 'propuesta', retoId, titulo: z.reto.titulo, ...propuesta }, true);
    },
    preparar_mensaje: async (e) => {
      if (e.donde === 'proyecto') {
        const { proyecto: p } = await fuentes.proyecto(e.id);
        return deja(
          {
            tipo: 'mensaje_proyecto',
            proyectoId: p.id,
            titulo: p.titulo,
            para: p[otraParte(yo.parte)].nombre,
            texto: e.texto,
          },
          true,
        );
      }
      const { reto: r } = await fuentes.reto(e.id);
      if (r.estado !== 'abierto' && r.estado !== 'borrador') throw new NoSePuede('Este reto ya no admite mensajes.');
      const quien =
        yo.parte === 'cliente' && e.propuesta_id ? r.candidaturas.find((c) => c.id === e.propuesta_id) : null;
      if (quien === undefined) throw new NoSePuede('Esa propuesta no está en este reto.');
      return deja(
        {
          tipo: 'mensaje_reto',
          retoId: r.id,
          candidaturaId: quien?.id ?? null,
          titulo: r.titulo,
          para: quien?.proveedor.nombre ?? (yo.parte === 'cliente' ? 'Landu' : 'El cliente'),
          texto: e.texto,
        },
        true,
      );
    },
    preparar_incidencia: async (e) => {
      const { proyecto: p } = await fuentes.proyecto(e.proyecto_id);
      const entrega = e.entrega_id ? p.entregas.find((x) => x.id === e.entrega_id) : null;
      if (entrega === undefined) throw new NoSePuede('Esa entrega no es de este proyecto.');
      return deja(
        {
          tipo: 'incidencia',
          proyectoId: p.id,
          titulo: p.titulo,
          entregaId: entrega?.id ?? null,
          entrega: entrega?.titulo ?? '',
          motivo: e.motivo,
          urgente: e.urgente,
          texto: e.texto,
        },
        e.corrige,
      );
    },
    ver_idea: async (e) => {
      const i = await fuentes.idea(e.id);
      return {
        ...{ id: i.id, titulo: i.titulo, descripcion: i.descripcion, loQueConvieneSaber: i.alcance, estado: i.estado },
        propuestaPor: i.autor.nombre,
        // Sin las notas: suelen decir quién se encarga, y puede ser alguien que no está dado de alta.
        archivosAdjuntos: i.archivos.map((a) => ({
          id: a.id,
          nombre: a.nombre,
          sePuedeLeer: SE_LEEN.includes(extension(a.nombre)),
        })),
        // Lo que se escriben entre compañeros, no: solo si hay algo sin contestar.
        leHanPreguntadoYNoHaContestado: i.mensajes.length > 0 && i.mensajes.at(-1)!.autorId !== yo.personaId,
        decisiones: i.pasos.map(({ que, persona, at }) => ({ que, persona, at })),
      };
    },
    leer_archivo: async (e) => {
      if (++leidos > DOCUMENTOS_A_LA_VEZ)
        throw new NoSePuede('Ya has leído bastantes en esta pregunta. Contesta con lo que tienes y di cuáles faltan.');
      const leido = await fuentes.documento(e.id);
      if (!leido) throw new NoSePuede('Ese archivo no tiene texto. Pide a la persona que te cuente qué hay en él.');
      return leido;
    },
    preparar_reto: async ({ idea_id: ideaId, corrige, ...texto }) => {
      const i = ideaId ? await fuentes.idea(ideaId) : null;
      if (i && !accionesIdea(i, { id: yo.personaId, papel: yo.papel }).includes('mejorar'))
        throw new NoSePuede('Esa idea ya está decidida y no se puede cambiar.');
      return deja({ tipo: 'reto', idea: i && { id: i.id, version: i.version }, ...texto }, corrige || i !== null);
    },
  };

  return {
    borradores,
    /** Lo que se le devuelve al modelo, ya sin datos personales. Un error suyo se le cuenta para que lo corrija. */
    async usar(nombre: string, entrada: unknown): Promise<{ texto: string; mal: boolean }> {
      const mal = (texto: string) => ({ texto, mal: true });
      if (!permitidas.has(nombre)) return mal('Esa herramienta no existe.');
      const leida = ENTRADAS[nombre as Nombre].safeParse(enTextos(entrada, tapador.destapar));
      if (!leida.success) return mal(leida.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
      try {
        const sale = await (HACER[nombre as Nombre] as (e: unknown) => Promise<object>)(leida.data);
        return { texto: JSON.stringify(enTextos(sale, tapador.tapar)), mal: false };
      } catch (e) {
        if (e instanceof NoSePuede) return mal(e.message);
        // Un archivo que no se deja leer: el motivo ya está escrito para personas.
        if (e instanceof HttpException && [409, 422].includes(e.getStatus())) return mal(e.message);
        if (e instanceof HttpException && e.getStatus() === 404) return mal('No existe o esta persona no puede verlo.');
        throw e;
      }
    },
  };
}
