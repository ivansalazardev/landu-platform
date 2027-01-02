import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CONDICIONES_VERSION,
  FALTAN_CONDICIONES,
  Ajustes,
  AltaEmpresa,
  AltaProyecto,
  CondicionesZona,
  DatosEmpresa,
  EmpresaPanel,
  InicioZona,
  PlataformaPanel,
  ProyectoZona,
  RelacionZona,
  Yo,
  TIPOS_AVISO,
  type TipoAviso,
} from '@landu/contracts';
import {
  actuar,
  actuarLandu,
  cancelado,
  terminado,
  calcularRelaciones,
  calcularReputacion,
  cierreValoraciones,
  firmado,
  otraParte,
  pagosDe,
  primerosPasos,
  publica,
  ReglaError,
  resumir,
  tareas,
  valoracionesVisibles,
  vistaDe,
  type Accion,
  type AccionLandu,
  type Contexto,
  type EmpresaRef,
  type Parte,
  type PerfilProveedor,
  type Proyecto,
} from '@landu/core';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { DECLARADO, PERFIL } from './declarado';
import { CONEXION, HAY_ASISTENTE, HAY_VOZ } from './marcas';
import { AltasService } from './altas.service';
import { ArchivosService } from './archivos.service';
import { avisoDeCondiciones, avisosDeProyecto } from './avisos';
import { AvisosService, huella, secreto } from './avisos.service';
import { FamaService } from './fama.service';
import { ProyectosRepo } from './proyectos.repo';
import { RegistroService } from './registro.service';
import { RetosZonaService } from './retos-zona.service';
import { transaccion } from './transaccion';

const DIA = 86_400_000;
export const SESION_MS = 14 * DIA;

/** Los que le pueden llegar, según a qué tiene acceso. */
const avisosPosibles = (yo: Yo): TipoAviso[] =>
  yo.parte === 'proveedor' ? ['retos', 'mensajes', 'licitaciones'] : ['mensajes', 'ideas'];

@Injectable()
export class ZonaService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ProyectosRepo) private readonly repo: ProyectosRepo,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(AltasService) private readonly altas: AltasService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(RegistroService) private readonly registro: RegistroService,
    @Inject(FamaService) private readonly fama: FamaService,
    @Inject(ArchivosService) private readonly archivos: ArchivosService,
    @Inject(HAY_ASISTENTE) private readonly hayAsistente: boolean,
    @Inject(HAY_VOZ) private readonly hayVoz: boolean,
    @Inject(CONEXION) private readonly conexion: string | null,
  ) {}

  // ---------- Entrar ----------

  /** El enlace sirve una vez. Devuelve el secreto de la sesión, que solo conoce el navegador. */
  async entrar(enlace: string): Promise<string> {
    const sesion = secreto();
    // Todo o nada: si algo falla, el enlace no se gasta.
    await transaccion(this.db, async (c) => {
      const { rows } = await c.query<{ persona_id: string | null }>(
        `WITH usado AS (
           UPDATE accesos SET usado_at = now() WHERE enlace_hash = $1 AND usado_at IS NULL AND caduca_at > now()
           RETURNING empresa_id, persona, persona_id
         )
         INSERT INTO sesiones (sesion_hash, empresa_id, persona, caduca_at, persona_id)
         SELECT $2, empresa_id, persona, $3, persona_id FROM usado RETURNING persona_id`,
        [huella(enlace), huella(sesion), new Date(Date.now() + SESION_MS)],
      );
      if (!rows[0]) {
        const nueva = await this.registro.confirmar(c, huella(enlace));
        if (!nueva) throw new UnauthorizedException();
        await c.query(
          'INSERT INTO sesiones (sesion_hash, empresa_id, persona, caduca_at, persona_id) VALUES ($1, $2, $3, $4, $5)',
          [huella(sesion), nueva.empresaId, nueva.persona, new Date(Date.now() + SESION_MS), nueva.id],
        );
        return;
      }
      if (!rows[0].persona_id) return;
      // Abrir el enlace demuestra que el correo es suyo. Entrar por el dominio exige que siga activado.
      const { rowCount } = await c.query(
        `UPDATE personas p SET entro_at = coalesce(p.entro_at, now()) FROM empresas e
         WHERE p.id = $1 AND e.id = p.empresa_id AND p.baja_at IS NULL
           AND (p.firme OR p.origen <> 'dominio' OR e.dominio = split_part(lower(p.correo), '@', 2))`,
        [rows[0].persona_id],
      );
      if (!rowCount) throw new UnauthorizedException();
    }).catch((e: { code?: string }) => {
      // Mientras tanto ha entrado con otra empresa.
      if (e.code === '23505') throw new UnauthorizedException();
      throw e;
    });
    await this.db.pool.query('DELETE FROM sesiones WHERE caduca_at < now()');
    this.avisos.empezar();
    return sesion;
  }

  async salir(sesion: string | null): Promise<void> {
    if (sesion) await this.db.pool.query('DELETE FROM sesiones WHERE sesion_hash = $1', [huella(sesion)]);
  }

  /** Quién es, según el servidor. Ni la empresa ni el papel vienen en la petición. */
  private async identificar(sesion: string | null): Promise<{ yo: Yo; aceptadas: boolean }> {
    if (!sesion) throw new UnauthorizedException();
    const { rows } = await this.db.pool.query<Yo & { aceptadas: boolean }>(
      `SELECT e.id AS "empresaId", e.nombre AS empresa, e.parte, coalesce(p.nombre, s.persona) AS persona,
         p.id AS "personaId", coalesce(p.papel, 'responsable') AS papel, ${DECLARADO},
         EXISTS (SELECT 1 FROM condiciones_aceptadas c WHERE c.empresa_id = e.id AND c.version = $2) AS aceptadas
       FROM sesiones s JOIN empresas e ON e.id = s.empresa_id LEFT JOIN personas p ON p.id = s.persona_id
       WHERE s.sesion_hash = $1 AND s.caduca_at > now() AND p.baja_at IS NULL`,
      [huella(sesion), CONDICIONES_VERSION],
    );
    if (!rows[0]) throw new UnauthorizedException();
    const { aceptadas, ...yo } = rows[0];
    return { yo, aceptadas };
  }

  /** Nadie usa la zona hasta que un responsable de su empresa acepta las condiciones que están en vigor. */
  async quienSea(sesion: string | null): Promise<Yo> {
    const { yo, aceptadas } = await this.identificar(sesion);
    if (!aceptadas) throw new HttpException('Falta aceptar las condiciones de uso.', FALTAN_CONDICIONES);
    return yo;
  }

  /** Lo normal en la zona: quien solo propone ideas no pasa de aquí. */
  async quien(sesion: string | null): Promise<Yo> {
    const yo = await this.quienSea(sesion);
    if (yo.papel !== 'responsable') throw new ForbiddenException();
    return yo;
  }

  // ---------- Condiciones de uso ----------

  async condiciones(sesion: string | null): Promise<CondicionesZona> {
    const { yo, aceptadas } = await this.identificar(sesion);
    return {
      version: CONDICIONES_VERSION,
      aceptadas,
      empresa: yo.empresa,
      parte: yo.parte,
      persona: yo.persona,
      puede: yo.papel === 'responsable',
    };
  }

  async aceptarCondiciones(sesion: string | null, version: string): Promise<void> {
    const { yo } = await this.identificar(sesion);
    if (yo.papel !== 'responsable') throw new ForbiddenException();
    if (version !== CONDICIONES_VERSION)
      throw new ConflictException('Las condiciones han cambiado mientras las leías. Vuelve a cargar la página.');
    await transaccion(this.db, async (c) => {
      const { rowCount } = await c.query(
        `INSERT INTO condiciones_aceptadas (empresa_id, version, persona_id, persona) VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [yo.empresaId, version, yo.personaId, yo.persona],
      );
      // Repetirlo, o que lo haga a la vez otro responsable, no cambia quién fue el primero ni manda otro correo.
      if (rowCount && yo.personaId)
        await this.avisos.apuntar(c, [avisoDeCondiciones({ personaId: yo.personaId, empresa: yo.empresa, version })]);
    });
    this.avisos.empezar();
  }

  // ---------- Cliente y proveedor ----------

  async inicio(yo: Yo): Promise<InicioZona> {
    const ahora = new Date();
    const manda = yo.papel === 'responsable';
    const proyectos = manda ? await this.repo.deEmpresas([yo.empresaId]) : [];
    const retos = manda ? await this.retos.inicio(yo) : { retos: [], tareasRetos: [], retosEnEspera: 0 };
    return {
      yo,
      tareas: proyectos.flatMap((p) => tareas(p, ahora)).filter((t) => t.para === yo.parte),
      proyectos: proyectos.map((p) => resumir(p, yo.parte, ahora)),
      reputacion: calcularReputacion(proyectos, yo.parte, ahora),
      ...retos,
      ...(await this.empezando(yo, retos.retos.length)),
      avisos: await this.susAvisos(yo),
      asistente: this.hayAsistente,
      voz: this.hayVoz && yo.parte === 'cliente',
      archivos: this.archivos.encendido,
      ideasPorDecidir: manda ? await this.porDecidir(yo) : 0,
      conexion: yo.parte === 'cliente' && yo.personaId ? this.conexion : null,
    };
  }

  /** Si es la primera vez que entra y qué le queda por hacer. */
  private async empezando(yo: Yo, retos: number): Promise<Pick<InicioZona, 'bienvenida' | 'primerosPasos'>> {
    const { rows } = await this.db.pool.query<{
      vista: boolean | null;
      quitada: boolean | null;
      ideas: number;
      companeros: number;
      oportunidades: number;
    }>(
      `SELECT p.bienvenida_at IS NOT NULL AS vista, p.guia_quitada_at IS NOT NULL AS quitada,
         (SELECT count(*)::int FROM ideas WHERE empresa_id = e.id) AS ideas,
         (SELECT count(*)::int FROM personas x WHERE x.empresa_id = e.id AND x.id IS DISTINCT FROM $2 AND x.baja_at IS NULL
            AND (x.firme OR x.origen = 'empresa')) + (e.dominio IS NOT NULL)::int AS companeros,
         (SELECT count(*)::int FROM licitaciones_guardadas WHERE empresa_id = e.id)
           + (SELECT count(*)::int FROM propuestas u JOIN candidaturas c ON c.id = u.candidatura_id
              WHERE c.proveedor_id = e.id) AS oportunidades
       FROM empresas e LEFT JOIN personas p ON p.id = $2 WHERE e.id = $1`,
      [yo.empresaId, yo.personaId],
    );
    const h = rows[0]!;
    return {
      // A quien entró sin correo no hay dónde apuntarle que ya la ha visto: se le da mientras falte lo suyo.
      bienvenida: yo.personaId ? !h.vista : !(yo.perfil ?? yo.datos),
      primerosPasos: h.quitada
        ? []
        : primerosPasos(yo, {
            retos: retos + h.ideas,
            hayEquipo: h.companeros > 0,
            oportunidades: h.oportunidades,
          }),
    };
  }

  /** Con quién trabaja y quién aparece en sus proyectos. */
  async implicadas(yo: Yo): Promise<{ empresas: EmpresaRef[]; personas: string[] }> {
    const proyectos = await this.repo.deEmpresas([yo.empresaId]);
    return {
      empresas: proyectos.flatMap((p) => [p.cliente, p.proveedor]),
      personas: proyectos.flatMap((p) =>
        [
          p.firmas.cliente?.persona,
          p.firmas.proveedor?.persona,
          p.cancelacion?.persona,
          ...p.mensajes.map((m) => (m.de === 'landu' ? null : m.persona)),
          ...p.entregas.flatMap((e) => e.envios.map((v) => v.revisadoPor)),
        ].flatMap((x) => x ?? []),
      ),
    };
  }

  private async porDecidir(yo: Yo): Promise<number> {
    const { rows } = await this.db.pool.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM ideas WHERE empresa_id = $1 AND estado IN ('recibida', 'aceptada')",
      [yo.empresaId],
    );
    return rows[0]!.n;
  }

  /** Las personas sin correo dado de alta no reciben avisos: no hay nada que ajustar. */
  private async susAvisos(yo: Yo): Promise<InicioZona['avisos']> {
    if (!this.avisos.hayCorreo) return null;
    const { rows } = await this.db.pool.query<{ sin_avisos: string[] }>(
      'SELECT sin_avisos FROM personas WHERE id = $1',
      [yo.personaId],
    );
    const sin = rows[0]?.sin_avisos;
    return sin ? Object.fromEntries(avisosPosibles(yo).map((t) => [t, !sin.includes(t)])) : null;
  }

  async ajustar(yo: Yo, { avisos: pedidos = {}, avisarRetos, nombre, bienvenida, quitarGuia }: Ajustes): Promise<void> {
    const avisos = { retos: avisarRetos, ...pedidos };
    // Los acuerdos se firman con el nombre: quien puede firmar no se lo cambia.
    if (nombre && yo.papel !== 'equipo') throw new ForbiddenException();
    await this.db.pool.query(
      `UPDATE personas SET nombre = coalesce($2, nombre),
         sin_avisos = ARRAY(SELECT unnest(sin_avisos) EXCEPT SELECT unnest($3::text[]) UNION SELECT unnest($4::text[])),
         bienvenida_at = CASE WHEN $5 THEN coalesce(bienvenida_at, now()) ELSE bienvenida_at END,
         guia_quitada_at = CASE WHEN $6 THEN coalesce(guia_quitada_at, now()) ELSE guia_quitada_at END
       WHERE id = $1`,
      [
        yo.personaId,
        nombre ?? null,
        TIPOS_AVISO.filter((t) => avisos[t] === true),
        TIPOS_AVISO.filter((t) => avisos[t] === false),
        bienvenida ?? false,
        quitarGuia ?? false,
      ],
    );
  }

  /** Lo que un proveedor cuenta de sí mismo: con ello se decide qué retos le llegan. */
  async cambiarPerfil(yo: Yo, perfil: PerfilProveedor): Promise<void> {
    if (yo.parte !== 'proveedor') throw new NotFoundException();
    // Los retos de una zona solo se ven desde ella y la ficha no dice cuál es: probando provincias se sabría.
    const { rowCount } = await this.db.pool.query(
      `UPDATE empresas SET perfil = $2,
         provincia_at = CASE WHEN perfil->>'provincia' IS DISTINCT FROM $3 THEN now() ELSE provincia_at END
       WHERE id = $1 AND (perfil IS NULL OR perfil->>'provincia' = $3 OR provincia_at IS NULL
                          OR provincia_at < now() - interval '30 days')`,
      [yo.empresaId, perfil, perfil.provincia],
    );
    if (!rowCount)
      throw new ConflictException('La provincia solo se puede cambiar una vez al mes. Si es un error, escríbenos.');
  }

  /** Lo que un cliente cuenta de su empresa: con ello se le enseñan las ayudas que le tocan. */
  async cambiarDatos(yo: Yo, datos: DatosEmpresa): Promise<void> {
    if (yo.parte !== 'cliente') throw new NotFoundException();
    await this.db.pool.query('UPDATE empresas SET perfil = $2 WHERE id = $1', [yo.empresaId, datos]);
  }

  async pagos(yo: Yo) {
    return pagosDe(await this.repo.deEmpresas([yo.empresaId]), yo.parte);
  }

  async relaciones(yo: Yo): Promise<RelacionZona[]> {
    const { rows } = await this.db.pool.query<{ otra_id: string }>(
      'SELECT otra_id FROM confianzas WHERE empresa_id = $1',
      [yo.empresaId],
    );
    const lista = calcularRelaciones(
      await this.repo.deEmpresas([yo.empresaId]),
      yo.parte,
      new Set(rows.map((r) => r.otra_id)),
    );
    const publicas = await this.fama.publicas(
      lista.map((r) => r.empresa.id),
      otraParte(yo.parte),
    );
    return lista.map((r) => ({ ...r, reputacion: publicas(r.empresa.id) }));
  }

  async confiar(yo: Yo, otraId: string, confianza: boolean): Promise<RelacionZona[]> {
    if (confianza) {
      const conocidas = calcularRelaciones(await this.repo.deEmpresas([yo.empresaId]), yo.parte, new Set());
      if (!conocidas.some((r) => r.empresa.id === otraId)) throw new NotFoundException();
      await this.db.pool.query('INSERT INTO confianzas (empresa_id, otra_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
        yo.empresaId,
        otraId,
      ]);
    } else {
      await this.db.pool.query('DELETE FROM confianzas WHERE empresa_id = $1 AND otra_id = $2', [yo.empresaId, otraId]);
    }
    return this.relaciones(yo);
  }

  async proyecto(yo: Yo, id: string): Promise<ProyectoZona> {
    const p = await this.repo.uno(id);
    // Que exista un proyecto de otros tampoco se dice.
    if (!p || p[yo.parte].id !== yo.empresaId) throw new NotFoundException();
    return this.paraZona(yo, p);
  }

  async actuar(yo: Yo, id: string, version: number, accion: Accion): Promise<ProyectoZona> {
    const p = await this.cambiar(id, version, accion, (actual) => {
      if (actual[yo.parte].id !== yo.empresaId) throw new NotFoundException();
      return actuar(actual, yo.parte, accion, contexto(yo.persona));
    });
    return this.paraZona(yo, p);
  }

  // ---------- Landu ----------

  async plataforma(): Promise<PlataformaPanel> {
    const ahora = new Date();
    const { rows } = await this.db.pool.query<{
      id: string;
      nombre: string;
      parte: Parte;
      personas: string[];
      correos: string[];
      perfil: PerfilProveedor | null;
    }>(
      `SELECT e.id, e.nombre, e.parte, ${PERFIL} AS perfil,
         ARRAY(SELECT DISTINCT a.persona FROM accesos a WHERE a.empresa_id = e.id AND a.usado_at IS NOT NULL ORDER BY 1) AS personas,
         ARRAY(SELECT x.correo FROM personas x WHERE x.empresa_id = e.id AND x.papel = 'responsable' AND x.baja_at IS NULL ORDER BY 1) AS correos
       FROM empresas e WHERE NOT (e.por_revisar AND e.parte = 'proveedor') ORDER BY e.nombre, e.id`,
    );
    const proyectos = await this.repo.todos();
    const empresas = rows.map((e): EmpresaPanel => {
      const suyos = proyectos.filter((p) => p[e.parte].id === e.id);
      return { ...e, reputacion: publica(calcularReputacion(suyos, e.parte, ahora)) };
    });
    return {
      empresas,
      proyectos: proyectos.map((p) => ({ ...resumir(p, 'cliente', ahora), cliente: p.cliente.nombre })),
      mediaciones: proyectos.filter((p) =>
        p.incidencias.some((i) => i.estado === 'mediacion' || i.estado === 'propuesta'),
      ),
      cancelaciones: proyectos.filter((p) => p.cancelacion && !cancelado(p)),
      ...(await this.retos.panel()),
      solicitudes: await this.altas.pendientes(),
      hayCorreo: this.avisos.hayCorreo,
    };
  }

  async crearEmpresa(alta: AltaEmpresa): Promise<PlataformaPanel> {
    await this.db.pool.query('INSERT INTO empresas (nombre, parte) VALUES ($1, $2)', [alta.nombre, alta.parte]);
    return this.plataforma();
  }

  async crearProyecto(alta: AltaProyecto): Promise<{ id: string }> {
    const id = await this.repo.transaccion(async (c) => {
      const nuevo = await this.repo.insertar(c, alta);
      if (nuevo) await this.avisos.apuntar(c, avisosDeProyecto(null, (await this.repo.uno(nuevo, c))!, new Date()));
      return nuevo;
    });
    this.avisos.empezar();
    if (!id) throw new BadRequestException('Elige un cliente y un proveedor que ya estén dados de alta.');
    return { id };
  }

  actuarLandu(id: string, version: number, accion: AccionLandu): Promise<Proyecto> {
    return this.cambiar(id, version, accion, (p) => actuarLandu(p, accion, contexto('Landu')));
  }

  // ---------- Común ----------

  private async cambiar(
    id: string,
    version: number,
    accion: Accion | AccionLandu,
    hacer: (p: Proyecto) => Proyecto,
  ): Promise<Proyecto> {
    try {
      const p = await this.repo.cambiar(
        id,
        (actual) => {
          const nuevo = hacer(actual);
          // Se comprueba después de los permisos, para no dar pistas de proyectos ajenos.
          if (accion.tipo !== 'mensaje' && actual.version !== version)
            throw new ReglaError('El proyecto ha cambiado mientras lo mirabas. Revísalo y vuelve a intentarlo.');
          return nuevo;
        },
        async (c, antes, despues) => {
          await this.avisos.apuntar(c, avisosDeProyecto(antes, despues, new Date()));
          if (cancelado(despues) && !cancelado(antes) && !firmado(despues)) await this.retos.reabrirDe(c, id);
          if (cancelado(despues) && !cancelado(antes) && firmado(despues))
            await this.retos.contarDe(c, id, 'El proyecto de tu idea se ha cancelado');
          if (terminado(despues) && !terminado(antes))
            await this.retos.contarDe(c, id, 'El proyecto de tu idea ha terminado');
        },
      );
      if (!p) throw new NotFoundException();
      this.avisos.empezar();
      return p;
    } catch (e) {
      if (e instanceof ReglaError) throw new ConflictException(e.message);
      throw e;
    }
  }

  private async paraZona(yo: Yo, p: Proyecto): Promise<ProyectoZona> {
    const ahora = new Date();
    const otra = otraParte(yo.parte);
    return {
      proyecto: vistaDe(p, yo.parte, ahora),
      tareas: tareas(p, ahora),
      otra: (await this.fama.publicas([p[otra].id], otra))(p[otra].id),
      otraHaValorado: p.valoraciones[otra] !== null,
      cierreValoraciones: cierreValoraciones(p),
      valoracionesVisibles: valoracionesVisibles(p, ahora),
    };
  }
}

const contexto = (persona: string): Contexto => ({ persona, ahora: new Date(), nuevoId: randomUUID });
