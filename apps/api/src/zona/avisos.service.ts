import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Conexion, DbConnection } from '@landu/db';
import type { EnviarAviso } from '../retos/correo';
import { DB, ENVIAR_AVISO } from '../retos/retos.service';
import type { Aviso } from './avisos';
import { transaccion } from './transaccion';

export const WEB_URL = Symbol('WEB_URL');
export const ENLACE_MS = 7 * 86_400_000;
export const huella = (secreto: string) => createHash('sha256').update(secreto).digest();
export const secreto = () => randomBytes(32).toString('base64url');

const INTENTOS = 8;
const POR_TANDA = 50;
/** Pedir el enlace muchas veces seguidas no llena el buzón de nadie. */
const ESPERA_ENLACE = '2 minutes';

interface Fila {
  id: string;
  persona_id: string | null;
  empresa_id: string | null;
  nombre: string | null;
  correo: string | null;
  da_acceso: boolean;
  asunto: string;
  texto: string;
  ruta: string;
}

/** Cola de correos: se apuntan en la misma transacción que el cambio y se envían después. */
@Injectable()
export class AvisosService {
  private readonly log = new Logger('Avisos');
  private enCurso: Promise<void> | null = null;

  constructor(
    @Inject(DB) private readonly db: DbConnection,
    @Inject(ENVIAR_AVISO) private readonly enviar: EnviarAviso | null,
    @Inject(WEB_URL) private readonly web: string,
  ) {}

  get hayCorreo(): boolean {
    return this.enviar !== null;
  }

  /** Sin correo configurado no se apunta nada: el día que se configure saldrían todos de golpe. */
  async apuntar(c: Pick<Conexion, 'query'>, avisos: Aviso[]): Promise<void> {
    if (!this.enviar) return;
    for (const a of avisos) {
      const datos = [a.asunto, a.texto, a.ruta];
      if (a.para === 'landu')
        await c.query('INSERT INTO avisos (da_acceso, asunto, texto, ruta) VALUES (FALSE, $1, $2, $3)', datos);
      else {
        const [filtro, valor] =
          'empresaId' in a.para
            ? ['p.empresa_id = $4', a.para.empresaId]
            : ["e.parte = 'proveedor' AND p.avisar_retos AND p.empresa_id <> ALL($4)", a.para.proveedoresSalvo];
        await c.query(
          `INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta)
           SELECT p.id, FALSE, $1::text, $2::text, $3::text FROM personas p JOIN empresas e ON e.id = p.empresa_id WHERE ${filtro}
             AND NOT EXISTS (SELECT 1 FROM avisos x WHERE x.persona_id = p.id AND x.enviado_at IS NULL AND x.intentos < ${INTENTOS}
                             AND x.asunto = $1 AND x.ruta = $3)`,
          [...datos, valor],
        );
      }
    }
  }

  /** Manda un enlace para entrar a quien tenga ese correo. No dice si existe. */
  async mandarEnlace(correo: string, asunto = 'Tu enlace para entrar en Landu', texto = ''): Promise<void> {
    if (!this.enviar) return;
    await this.db.pool.query(
      `INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta)
       SELECT id, TRUE, $2, $3, '' FROM personas p WHERE lower(correo) = lower($1)
         AND NOT EXISTS (SELECT 1 FROM avisos x WHERE x.persona_id = p.id AND x.da_acceso
                         AND x.creado_at > now() - interval '${ESPERA_ENLACE}')`,
      [correo, asunto, texto],
    );
    this.empezar();
  }

  /** Envía sin hacer esperar a quien lo ha provocado. */
  empezar(): void {
    this.enCurso = (this.enCurso ?? Promise.resolve()).then(() => this.enviarPendientes()).catch(() => undefined);
  }
  async terminar(): Promise<void> {
    await this.enCurso;
  }

  async enviarPendientes(): Promise<void> {
    if (!this.enviar) return;
    for (let i = 0; i < POR_TANDA; i += 1) if (!(await this.enviarUno(this.enviar))) return;
  }

  /** Dos servidores a la vez no envían el mismo. Si falla, se reintenta cada vez más tarde y no frena a los demás. */
  private enviarUno(enviar: EnviarAviso): Promise<boolean> {
    return transaccion(this.db, async (c) => {
      const { rows } = await c.query<Fila>(
        `SELECT a.id, a.persona_id, p.empresa_id, p.nombre, p.correo, a.da_acceso, a.asunto, a.texto, a.ruta
         FROM avisos a LEFT JOIN personas p ON p.id = a.persona_id
         WHERE a.enviado_at IS NULL AND a.probar_at <= now() AND a.intentos < ${INTENTOS}
         ORDER BY a.creado_at LIMIT 1 FOR UPDATE OF a SKIP LOCKED`,
      );
      const a = rows[0];
      if (!a) return false;
      const enlace = a.da_acceso ? secreto() : null;
      try {
        await enviar({
          para: a.correo ?? undefined,
          asunto: a.asunto,
          texto: this.redactar(a, enlace),
        });
      } catch (e) {
        // Ni a quién ni qué: solo que ha fallado.
        this.log.error(`No se ha podido enviar un aviso: ${(e as { code?: string }).code ?? 'error'}`);
        await c.query(
          "UPDATE avisos SET intentos = intentos + 1, probar_at = now() + interval '5 minutes' * 2 ^ intentos WHERE id = $1",
          [a.id],
        );
        return true;
      }
      if (enlace)
        await c.query('INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at) VALUES ($1, $2, $3, $4)', [
          huella(enlace),
          a.empresa_id,
          a.nombre,
          new Date(Date.now() + ENLACE_MS),
        ]);
      await c.query('UPDATE avisos SET enviado_at = now() WHERE id = $1', [a.id]);
      return true;
    });
  }

  private redactar(a: Fila, enlace: string | null): string {
    if (!a.persona_id) return [a.texto, `${this.web}/panel/plataforma`].join('\n\n');
    return [
      `Hola, ${a.nombre!.split(' ')[0]}:`,
      a.texto,
      enlace
        ? `Entra con este enlace. Sirve una vez y caduca en 7 días:\n${this.web}/entrar#${enlace}`
        : `Míralo aquí:\n${this.web}/zona/${a.ruta}`,
      enlace ? 'Si no lo has pedido tú, no hagas nada.' : '',
      'Landu',
    ]
      .filter(Boolean)
      .join('\n\n');
  }
}
