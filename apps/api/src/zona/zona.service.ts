import { createHash, randomBytes, randomUUID } from 'node:crypto';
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
  Yo,
} from '@landu/contracts';
import {
  actuar,
  actuarLandu,
  calcularRelaciones,
  calcularReputacion,
  cierreValoraciones,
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
  type Parte,
  type Proyecto,
  type ReputacionPublica,
} from '@landu/core';
import type { DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import { ProyectosRepo } from './proyectos.repo';

const DIA = 86_400_000;
const ENLACE_MS = 7 * DIA;
export const SESION_MS = 14 * DIA;
const huella = (secreto: string) => createHash('sha256').update(secreto).digest();
const secreto = () => randomBytes(32).toString('base64url');

@Injectable()
export class ZonaService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ProyectosRepo) private readonly repo: ProyectosRepo,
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
    };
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
    const publicas = await this.publicas(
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
    const { rows } = await this.db.pool.query<{ id: string; nombre: string; parte: Parte; personas: string[] }>(
      `SELECT e.id, e.nombre, e.parte,
         ARRAY(SELECT DISTINCT a.persona FROM accesos a WHERE a.empresa_id = e.id AND a.usado_at IS NOT NULL ORDER BY 1) AS personas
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
    };
  }

  async crearEmpresa(alta: AltaEmpresa): Promise<PlataformaPanel> {
    await this.db.pool.query('INSERT INTO empresas (nombre, parte) VALUES ($1, $2)', [alta.nombre, alta.parte]);
    return this.plataforma();
  }

  /** El enlace se enseña una vez: aquí solo queda su huella. */
  async crearAcceso(empresaId: string, persona: string): Promise<{ enlace: string }> {
    const enlace = secreto();
    const { rowCount } = await this.db.pool.query(
      'INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at) SELECT $1, id, $3, $4 FROM empresas WHERE id = $2',
      [huella(enlace), empresaId, persona, new Date(Date.now() + ENLACE_MS)],
    );
    if (!rowCount) throw new NotFoundException();
    return { enlace };
  }

  async crearProyecto(alta: AltaProyecto): Promise<{ id: string }> {
    const id = await this.repo.crear(alta);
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
      const p = await this.repo.cambiar(id, (actual) => {
        const nuevo = hacer(actual);
        // Se comprueba después de los permisos, para no dar pistas de proyectos ajenos.
        if (accion.tipo !== 'mensaje' && actual.version !== version)
          throw new ReglaError('El proyecto ha cambiado mientras lo mirabas. Revísalo y vuelve a intentarlo.');
        return nuevo;
      });
      if (!p) throw new NotFoundException();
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
      otra: (await this.publicas([p[otra].id], otra))(p[otra].id),
      otraHaValorado: p.valoraciones[otra] !== null,
      cierreValoraciones: cierreValoraciones(p),
      valoracionesVisibles: valoracionesVisibles(p, ahora),
    };
  }

  private async publicas(ids: string[], parte: Parte): Promise<(id: string) => ReputacionPublica> {
    const ahora = new Date();
    const proyectos = await this.repo.deEmpresas(ids);
    return (id) =>
      publica(
        calcularReputacion(
          proyectos.filter((p) => p[parte].id === id),
          parte,
          ahora,
        ),
      );
  }
}

const contexto = (persona: string): Contexto => ({ persona, ahora: new Date(), nuevoId: randomUUID });
