import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AltaReto, PeticionRetoLandu, RetoAbierto, RetoEntrante, RetoEntranteResumen, Yo } from '@landu/contracts';
import {
  actuarReto,
  acuerdoDe,
  puedeProponer,
  reabrir,
  ReglaError,
  pistas,
  resumirReto,
  tareasReto,
  textosFicha,
  vistaCliente,
  vistaProveedor,
  type AccionReto,
  type AccionRetoLandu,
  type EmpresaRef,
  type Parte,
  type Quien,
  type RetoZona,
} from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { DB, type DeCliente } from '../retos/retos.service';
import { BIENVENIDA } from './altas.service';
import { avisosDeProyecto, avisosDeReto } from './avisos';
import { AvisosService } from './avisos.service';
import { FamaService } from './fama.service';
import { ProyectosRepo } from './proyectos.repo';
import { RetosRepo } from './retos.repo';

type Entrante = RetoEntrante & Partial<DeCliente>;

/** Retos anónimos y propuestas. Lo que sale hacia una empresa pasa siempre por su vista: nunca el reto completo. */
@Injectable()
export class RetosZonaService {
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(RetosRepo) private readonly repo: RetosRepo,
    @Inject(ProyectosRepo) private readonly proyectos: ProyectosRepo,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(FamaService) private readonly fama: FamaService,
  ) {}

  // ---------- Cliente y proveedor ----------

  async inicio(yo: Yo) {
    const ahora = new Date();
    const todos = await (yo.parte === 'cliente'
      ? this.repo.deCliente(yo.empresaId)
      : this.repo.deProveedor(yo.empresaId));
    return {
      retos: todos.flatMap((r) => this.ver(yo, r) ?? []).map((r) => resumirReto(r, yo.parte, ahora)),
      tareasRetos: todos.flatMap((r) => tareasReto(r, ahora)).filter((t) => t.empresaId === yo.empresaId),
    };
  }

  /** Quién hay detrás de los retos que ve, aunque aún no pueda saberlo: para que no llegue a la IA dentro de un texto. */
  async implicadas(yo: Yo): Promise<{ empresas: EmpresaRef[]; personas: string[] }> {
    const suyos = (
      await (yo.parte === 'cliente' ? this.repo.deCliente(yo.empresaId) : this.repo.deProveedor(yo.empresaId))
    ).filter((r) => this.ver(yo, r));
    const candidaturas = yo.parte === 'cliente' ? suyos.flatMap((r) => r.candidaturas) : [];
    return {
      empresas: [...suyos.map((r) => r.cliente), ...candidaturas.map((c) => c.proveedor)],
      personas: [
        ...candidaturas.flatMap((c) => c.propuestas.map((p) => p.persona)),
        ...suyos.flatMap((r) => r.mensajes).flatMap((m) => (m.de === 'landu' ? [] : m.persona)),
      ],
    };
  }

  async uno(yo: Yo, id: string): Promise<RetoAbierto> {
    const r = await this.repo.uno(id);
    return this.paraZona(yo, r);
  }

  async actuar(yo: Yo, id: string, accion: AccionReto): Promise<RetoAbierto> {
    const quien: Quien = { parte: yo.parte, empresa: { id: yo.empresaId, nombre: yo.empresa } };
    const r = await this.cambiar(id, async (actual, c) => {
      // Que exista un reto que no puede ver tampoco se dice.
      if (!this.ver(yo, actual)) throw new NotFoundException();
      const nuevo = actuarReto(actual, quien, accion, this.contexto(yo.persona));
      if (accion.tipo === 'elegir') nuevo.proyectoId = await this.crearProyecto(c, nuevo);
      return nuevo;
    });
    return this.paraZona(yo, r);
  }

  private ver(yo: Yo, r: RetoZona): RetoZona | null {
    if (yo.parte === 'proveedor') return vistaProveedor(r, yo.empresaId);
    return r.cliente.id === yo.empresaId ? vistaCliente(r) : null;
  }

  private async paraZona(yo: Yo, r: RetoZona | null): Promise<RetoAbierto> {
    const reto = r && this.ver(yo, r);
    if (!r || !reto) throw new NotFoundException();
    if (yo.parte === 'proveedor') {
      const clienteTop = (await this.fama.publicas([r.cliente.id], 'cliente'))(r.cliente.id).top;
      return {
        reto,
        clienteTop,
        proveedoresTop: [],
        puedeProponer: puedeProponer(reto, reto.candidaturas[0], new Date()),
      };
    }
    const visibles = new Set(reto.candidaturas.map((c) => c.id));
    const suyos = r.candidaturas.filter((c) => visibles.has(c.id));
    const publicas = await this.fama.publicas(
      suyos.map((c) => c.proveedor.id),
      'proveedor',
    );
    return {
      reto,
      clienteTop: false,
      puedeProponer: false,
      proveedoresTop: suyos.filter((c) => publicas(c.proveedor.id).top).map((c) => c.id),
    };
  }

  /** El acuerdo sale de la propuesta elegida, en la misma transacción: no puede quedar un reto elegido sin proyecto. */
  private async crearProyecto(c: Conexion, r: RetoZona): Promise<string> {
    const proveedorId = r.candidaturas.find((x) => x.id === r.elegidaId)!.proveedor.id;
    const id = await this.proyectos.insertar(c, { ...acuerdoDe(r), clienteId: r.cliente.id, proveedorId });
    await this.avisos.apuntar(c, avisosDeProyecto(null, (await this.proyectos.uno(id, c))!, new Date()));
    return id;
  }

  /** Al cancelar un acuerdo sin aceptar, el cliente vuelve a poder elegir. */
  async reabrirDe(c: Conexion, proyectoId: string): Promise<void> {
    const id = await this.repo.delProyecto(c, proyectoId);
    const cambio = id && (await this.repo.cambiar(c, id, reabrir));
    if (cambio) await this.avisos.apuntar(c, avisosDeReto(cambio.antes, cambio.despues, new Date()));
  }

  // ---------- Landu ----------

  async panel() {
    const ahora = new Date();
    const retos = await this.repo.todos();
    const { rows } = await this.db.pool.query<{ id: string; datos: Entrante }>(
      `SELECT e.id, e.datos FROM retos_entrantes e WHERE e.archivado_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM retos r WHERE r.entrante_id = e.id) ORDER BY e.recibido_at DESC LIMIT 200`,
    );
    return {
      retos,
      tareasRetos: retos.flatMap((r) => tareasReto(r, ahora)).filter((t) => t.para === 'landu'),
      entrantes: rows.map(({ id, datos: d }): RetoEntranteResumen => ({
        id,
        clienteId: d.clienteId ?? null,
        titulo: d.titulo ?? '',
        alcance: d.alcance ?? '',
        empresa: d.empresa,
        nombre: d.nombre,
        email: d.email,
        descripcion: d.descripcion,
        sector: d.sector,
        provincia: d.provincia,
        presupuesto: d.presupuesto,
      })),
    };
  }

  /** Si el cliente es nuevo y escribió desde la web, se le da acceso: si no, nadie podría publicar la ficha. */
  async crear(a: AltaReto): Promise<{ id: string }> {
    let correo: string | null = null;
    const id = await this.repo.transaccion(async (c) => {
      const cliente = a.clienteId
        ? await this.empresa(c, a.clienteId, 'cliente')
        : (
            await c.query<EmpresaRef>(
              "INSERT INTO empresas (nombre, parte) VALUES ($1, 'cliente') RETURNING id, nombre",
              [a.clienteNuevo],
            )
          ).rows[0]!;
      if (pistas(textosFicha(a.ficha).join('\n'), [cliente.nombre]).length)
        throw new ConflictException(
          'La ficha dice quién es el cliente. Quita el nombre de la empresa, correos, webs y teléfonos.',
        );
      if (a.entranteId) {
        const { rows } = await c.query<{ datos: Entrante }>(
          'SELECT e.datos FROM retos_entrantes e WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM retos WHERE entrante_id = e.id) FOR UPDATE',
          [a.entranteId],
        );
        if (!rows[0]) throw new ConflictException('Ese reto ya está abierto en la plataforma.');
        const suyo = rows[0].datos.clienteId;
        if (suyo && suyo !== a.clienteId)
          throw new ConflictException(
            `Este reto lo ha contado ${rows[0].datos.empresa} desde su zona. Elígela en la lista.`,
          );
        if (!a.clienteId) {
          const { nombre, email } = rows[0].datos;
          const alta = await c.query(
            'INSERT INTO personas (empresa_id, nombre, correo) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
            [cliente.id, nombre, email.toLowerCase()],
          );
          if (alta.rowCount) correo = email;
          else {
            const otra = await c.query<{ nombre: string }>(
              `SELECT e.nombre FROM personas p JOIN empresas e ON e.id = p.empresa_id
               WHERE lower(p.correo) = lower($1) AND p.firme AND e.parte = 'cliente'`,
              [email],
            );
            if (otra.rows[0])
              throw new ConflictException(
                `Quien envió este reto ya entra con ${otra.rows[0].nombre}. Elígela en la lista.`,
              );
          }
        }
      }
      const nuevo = await this.repo.insertar(c, a, cliente.id);
      await this.avisos.apuntar(c, avisosDeReto(null, (await this.repo.uno(nuevo, c))!, new Date()));
      return nuevo;
    });
    if (correo) await this.avisos.mandarEnlace({ correo }, BIENVENIDA.asunto, BIENVENIDA.texto);
    this.avisos.empezar();
    return { id };
  }

  actuarLandu(id: string, p: PeticionRetoLandu): Promise<RetoZona> {
    const hacer = async (actual: RetoZona, c: Conexion) => {
      const accion: AccionRetoLandu =
        p.tipo === 'invitar' ? { tipo: 'invitar', proveedor: await this.empresa(c, p.proveedorId, 'proveedor') } : p;
      return actuarReto(actual, { parte: 'landu' }, accion, this.contexto('Landu'));
    };
    return this.cambiar(id, hacer, true);
  }

  // ---------- Común ----------

  private async empresa(c: Conexion, id: string, parte: Parte): Promise<EmpresaRef> {
    const { rows } = await c.query<EmpresaRef>('SELECT id, nombre FROM empresas WHERE id = $1 AND parte = $2', [
      id,
      parte,
    ]);
    if (!rows[0]) throw new BadRequestException('Esa empresa no está dada de alta.');
    return rows[0];
  }

  private async cambiar(
    id: string,
    hacer: (r: RetoZona, c: Conexion) => Promise<RetoZona>,
    deLandu = false,
  ): Promise<RetoZona> {
    try {
      const r = await this.repo.transaccion(async (c) => {
        const cambio = await this.repo.cambiar(c, id, (actual) => hacer(actual, c));
        if (!cambio) throw new NotFoundException();
        await this.avisos.apuntar(c, avisosDeReto(cambio.antes, cambio.despues, new Date(), deLandu));
        return cambio.despues;
      });
      this.avisos.empezar();
      return r;
    } catch (e) {
      if (e instanceof ReglaError) throw new ConflictException(e.message);
      throw e;
    }
  }

  private readonly contexto = (persona: string) => ({ persona, ahora: new Date(), nuevoId: randomUUID });
}
