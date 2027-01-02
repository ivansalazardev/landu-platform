import { Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { Registro } from '@landu/contracts';
import type { Conexion, DbConnection } from '@landu/db';
import { DB } from '../retos/retos.service';
import type { Aviso } from './avisos';
import { AvisosService } from './avisos.service';
import { REGISTRO_ABIERTO } from './marcas';
import { PersonasService } from './personas.service';
import { transaccion } from './transaccion';

/** Como mucho, tantos correos al día al mismo buzón: nadie usa el formulario para llenar el de otro. */
export const REGISTROS_AL_DIA = 3;
/** Y entre todos: escribir a muchas direcciones inventadas dejaría a Landu como correo no deseado. */
export const REGISTROS_EN_TOTAL = 200;

const LLENO: Aviso = {
  para: 'landu',
  asunto: 'El registro ha llegado a su tope de hoy',
  texto: 'Hasta mañana nadie más puede registrarse. Si no esperabas tanta gente, puede ser un abuso.',
  ruta: '',
};

/** Alguien se da de alta sin que intervenga Landu. La empresa existe cuando abre el enlace que le llega. */
@Injectable()
export class RegistroService {
  private readonly log = new Logger('Registro');
  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(AvisosService) private readonly avisos: AvisosService,
    @Inject(PersonasService) private readonly personas: PersonasService,
    @Inject(REGISTRO_ABIERTO) readonly abierto: boolean,
  ) {}

  /** Contesta igual exista o no el correo. A quien ya entra, o a quien su empresa deja entrar, le llega su enlace. */
  async pedir(r: Registro): Promise<void> {
    if (!this.abierto) throw new NotFoundException();
    if (!this.avisos.hayCorreo) throw new ServiceUnavailableException();
    if (r.parte === 'cliente') await this.personas.admitir(r.correo);
    const { rows: suyas } = await this.db.pool.query<{ rechazada: boolean; entra: boolean }>(
      // Una invitación sin contestar no le impide tener su propia cuenta; que Landu lo rechazara, sí.
      `SELECT (p.baja_at IS NOT NULL AND e.por_revisar) AS rechazada,
         (p.firme OR ($2 AND p.baja_at IS NULL AND p.origen = 'dominio'
                      AND e.dominio = split_part(lower(p.correo), '@', 2))) AS entra
       FROM personas p JOIN empresas e ON e.id = p.empresa_id WHERE lower(p.correo) = $1`,
      [r.correo, r.parte === 'cliente'],
    );
    if (suyas.some((p) => p.entra)) return this.avisos.mandarEnlace({ correo: r.correo });
    if (suyas.some((p) => p.rechazada)) return;
    const lleno = await transaccion(this.db, async (c) => {
      // De uno en uno: varios a la vez no se saltan los topes.
      await c.query("SELECT pg_advisory_xact_lock(hashtext('registro'))");
      // «ana+algo@…» llega al mismo buzón que «ana@…».
      const buzon = (campo: string) => `regexp_replace(${campo}, '[+][^@]*@', '@')`;
      const { rows } = await c.query<{ todos: number; suyos: number }>(
        `SELECT count(*)::int AS todos, count(*) FILTER (WHERE ${buzon('correo')} = ${buzon('$1::text')})::int AS suyos
         FROM registros WHERE creado_at > now() - interval '1 day'`,
        [r.correo],
      );
      const { todos, suyos } = rows[0]!;
      if (todos >= REGISTROS_EN_TOTAL) {
        this.log.warn('Se ha llegado al tope diario de registros.');
        const avisado = await c.query(
          "SELECT 1 FROM avisos WHERE asunto = $1 AND creado_at > now() - interval '1 day' LIMIT 1",
          [LLENO.asunto],
        );
        if (!avisado.rowCount) await this.avisos.apuntar(c, [LLENO]);
        return true;
      }
      if (suyos >= REGISTROS_AL_DIA) return false;
      const nuevo = await c.query<{ id: string }>(
        'INSERT INTO registros (parte, empresa, persona, correo) VALUES ($1, $2, $3, $4) RETURNING id',
        [r.parte, r.empresa, r.persona, r.correo],
      );
      await this.avisos.apuntarRegistro(c, nuevo.rows[0]!.id);
      return false;
    });
    this.avisos.empezar();
    // No dice nada de ese correo, y así nadie espera una carta que no va a llegar.
    if (lleno) throw new ServiceUnavailableException();
  }

  /** A quien pide su enlace sin haber confirmado, se le manda otra vez la confirmación. Nunca dice si la había. */
  async repetir(correo: string): Promise<void> {
    if (!this.abierto) return;
    const { rows } = await this.db.pool.query<Registro>(
      `SELECT parte, empresa, persona, correo FROM registros
       WHERE correo = $1 AND confirmado_at IS NULL ORDER BY creado_at DESC LIMIT 1`,
      [correo],
    );
    if (rows[0]) await this.pedir(rows[0]).catch(() => this.log.warn('No se ha podido repetir una confirmación.'));
  }

  /** Pasado un mes se borran, confirmados o no: ya no sirven. También con el registro cerrado. */
  async limpiar(): Promise<void> {
    await this.db.pool.query("DELETE FROM registros WHERE creado_at < now() - interval '30 days'");
  }

  /** Abrir el enlace demuestra que el correo es suyo: entonces se crea la empresa. `null` si el enlace no es de aquí. */
  async confirmar(c: Conexion, enlace: Buffer): Promise<{ empresaId: string; persona: string; id: string } | null> {
    if (!this.abierto) return null;
    const { rows } = await c.query<Registro>(
      `SELECT parte, empresa, persona, correo FROM registros
       WHERE enlace_hash = $1 AND caduca_at > now() AND confirmado_at IS NULL FOR UPDATE`,
      [enlace],
    );
    const r = rows[0];
    if (!r) return null;
    const deProveedor = r.parte === 'proveedor';
    const empresa = await c.query<{ id: string }>(
      'INSERT INTO empresas (nombre, parte, por_revisar) VALUES ($1, $2, TRUE) RETURNING id',
      [r.empresa, r.parte],
    );
    const empresaId = empresa.rows[0]!.id;
    const persona = await c.query<{ id: string }>(
      `INSERT INTO personas (empresa_id, nombre, correo, origen, entro_at) VALUES ($1, $2, $3, 'empresa', now())
       RETURNING id`,
      [empresaId, r.persona, r.correo],
    );
    // Como cualquier otro enlace usado: el panel lo lee para saber quién ha entrado.
    await c.query(
      `INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at, usado_at, persona_id)
       VALUES ($1, $2, $3, now(), now(), $4)`,
      [enlace, empresaId, r.persona, persona.rows[0]!.id],
    );
    // No se borran todavía: cuentan para los topes del día.
    await c.query('UPDATE registros SET confirmado_at = now() WHERE correo = $1', [r.correo]);
    await this.avisos.apuntar(c, [
      {
        para: 'landu',
        asunto: deProveedor ? 'Un proveedor se ha registrado' : 'Una empresa se ha registrado',
        texto: deProveedor
          ? 'No ve retos hasta que lo admitas en el panel.'
          : 'Ya puede contar sus retos. Hasta que la admitas en el panel, no puede invitar a su equipo.',
        ruta: '',
      },
    ]);
    return { empresaId, persona: r.persona, id: persona.rows[0]!.id };
  }
}
