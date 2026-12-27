import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  AltaEmpresa,
  AltaProyecto,
  EmpresaPanel,
  InicioZona,
  PlataformaPanel,
  ProyectoZona,
  RelacionZona,
  RetoDesdeZona,
  Yo,
} from '@landu/contracts';
import {
  actuar,
  actuarLandu,
  cancelado,
  calcularRelaciones,
  calcularReputacion,
  cierreValoraciones,
  firmado,
  otraParte,
  pagosDe,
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
  type Proyecto,
} from '@landu/core';
import type { DbConnection } from '@landu/db';
import { DB, RetosService } from '../retos/retos.service';
import { HAY_ASISTENTE } from './marcas';
import { AltasService } from './altas.service';
import { avisosDeProyecto } from './avisos';
import { AvisosService, huella, secreto } from './avisos.service';
import { FamaService } from './fama.service';
import { ProyectosRepo } from './proyectos.repo';
import { RetosZonaService } from './retos-zona.service';

const DIA = 86_400_000;
export const SESION_MS = 14 * DIA;

@Injectable()
export class ZonaService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ProyectosRepo) private readonly repo: ProyectosRepo,
    @Inject(RetosZonaService) private readonly retos: RetosZonaService,
    @Inject(AltasService) private readonly altas: AltasService,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(FamaService) private readonly fama: FamaService,
    @Inject(RetosService) private readonly entrantes: RetosService,
    @Inject(HAY_ASISTENTE) private readonly hayAsistente: boolean,
  ) {}

  // ---------- Entrar ----------

  /** El enlace sirve una vez. Devuelve el secreto de la sesión, que solo conoce el navegador. */
  async entrar(enlace: string): Promise<string> {
    const sesion = secreto();
    // En una sola orden: si algo falla, el enlace no se gasta.
    const { rowCount } = await this.db.pool.query(
      `WITH usado AS (
         UPDATE accesos SET usado_at = now() WHERE enlace_hash = $1 AND usado_at IS NULL AND caduca_at > now()
         RETURNING empresa_id, persona
       )
       INSERT INTO sesiones (sesion_hash, empresa_id, persona, caduca_at) SELECT $2, empresa_id, persona, $3 FROM usado`,
      [huella(enlace), huella(sesion), new Date(Date.now() + SESION_MS)],
    );
    if (!rowCount) throw new UnauthorizedException();
    await this.db.pool.query('DELETE FROM sesiones WHERE caduca_at < now()');
    return sesion;
  }

  async salir(sesion: string | null): Promise<void> {
    if (sesion) await this.db.pool.query('DELETE FROM sesiones WHERE sesion_hash = $1', [huella(sesion)]);
  }

  /** Quién es, según el servidor. La empresa nunca viene en la petición. */
  async quien(sesion: string | null): Promise<Yo> {
    if (!sesion) throw new UnauthorizedException();
    const { rows } = await this.db.pool.query<{ id: string; nombre: string; parte: Parte; persona: string }>(
      `SELECT e.id, e.nombre, e.parte, s.persona FROM sesiones s JOIN empresas e ON e.id = s.empresa_id
       WHERE s.sesion_hash = $1 AND s.caduca_at > now()`,
      [huella(sesion)],
    );
    const f = rows[0];
    if (!f) throw new UnauthorizedException();
    return { empresaId: f.id, empresa: f.nombre, parte: f.parte, persona: f.persona };
  }

  // ---------- Cliente y proveedor ----------

  async inicio(yo: Yo): Promise<InicioZona> {
    const ahora = new Date();
    const proyectos = await this.repo.deEmpresas([yo.empresaId]);
    return {
      yo,
      tareas: proyectos.flatMap((p) => tareas(p, ahora)).filter((t) => t.para === yo.parte),
      proyectos: proyectos.map((p) => resumir(p, yo.parte, ahora)),
      reputacion: calcularReputacion(proyectos, yo.parte, ahora),
      ...(await this.retos.inicio(yo)),
      avisarRetos: await this.avisarRetos(yo),
      asistente: this.hayAsistente,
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

  /** Las personas sin correo dado de alta no reciben avisos: no hay nada que ajustar. */
  private async avisarRetos(yo: Yo): Promise<boolean | null> {
    if (yo.parte !== 'proveedor' || !this.avisos.hayCorreo) return null;
    const { rows } = await this.db.pool.query<{ avisar_retos: boolean }>(
      'SELECT avisar_retos FROM personas WHERE empresa_id = $1 AND nombre = $2 LIMIT 1',
      [yo.empresaId, yo.persona],
    );
    return rows[0]?.avisar_retos ?? null;
  }

  async ajustar(yo: Yo, avisarRetos: boolean): Promise<void> {
    await this.db.pool.query('UPDATE personas SET avisar_retos = $3 WHERE empresa_id = $1 AND nombre = $2', [
      yo.empresaId,
      yo.persona,
      avisarRetos,
    ]);
  }

  /** Un reto nuevo de una empresa que ya es cliente. Quién es lo sabe el servicio: no se le vuelve a preguntar. */
  async contarReto(yo: Yo, { envioId, descripcion }: RetoDesdeZona): Promise<void> {
    if (yo.parte !== 'cliente') throw new NotFoundException();
    const { rows } = await this.db.pool.query<{ correo: string }>(
      'SELECT correo FROM personas WHERE empresa_id = $1 AND nombre = $2 LIMIT 1',
      [yo.empresaId, yo.persona],
    );
    await this.entrantes.guardarDeCliente(envioId, {
      clienteId: yo.empresaId,
      empresa: yo.empresa,
      nombre: yo.persona,
      email: rows[0]?.correo ?? '',
      descripcion,
    });
    void this.entrantes.avisarPendientes();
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
    }>(
      `SELECT e.id, e.nombre, e.parte,
         ARRAY(SELECT DISTINCT a.persona FROM accesos a WHERE a.empresa_id = e.id AND a.usado_at IS NOT NULL ORDER BY 1) AS personas,
         ARRAY(SELECT x.correo FROM personas x WHERE x.empresa_id = e.id ORDER BY 1) AS correos
       FROM empresas e ORDER BY e.nombre, e.id`,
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
