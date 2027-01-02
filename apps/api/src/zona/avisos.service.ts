import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { encaja, SIN_NOMBRE, type PerfilProveedor } from '@landu/core';
import type { Conexion, DbConnection } from '@landu/db';
import { componer, nombreDePila } from '../retos/carta';
import { CONFIRMACION, motivo, type EnviarAviso } from '../retos/correo';
import { DB, ENVIAR_AVISO, WEB_URL } from '../retos/retos.service';
import type { Aviso, Destino } from './avisos';
import { transaccion } from './transaccion';

export const ENLACE_MS = 7 * 86_400_000;
export const huella = (secreto: string) => createHash('sha256').update(secreto).digest();
export const secreto = () => randomBytes(32).toString('base64url');

const INTENTOS = 8;
const POR_TANDA = 50;
/** Pedir el enlace muchas veces seguidas no llena el buzón de nadie. */
const ESPERA_ENLACE = '2 minutes';

/** Qué dice el botón, según la pantalla a la que lleva. */
const BOTON: Record<string, string> = {
  retos: 'Ver el reto',
  proyectos: 'Ver el proyecto',
  ideas: 'Ver las ideas',
  licitaciones: 'Ver la licitación',
};

interface Fila {
  id: string;
  /** El reto de la web que se confirma. */
  entrante_id: string | null;
  /** Quien se registra y aún no ha confirmado su correo. */
  registro_id: string | null;
  /** El plan de proyecto que se ha pedido desde la web. */
  plan_id: string | null;
  persona_id: string | null;
  empresa_id: string | null;
  empresa: string | null;
  nombre: string | null;
  correo: string | null;
  da_acceso: boolean;
  tipo: string | null;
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
      const tipo = a.tipo ?? null;
      if (a.para === 'landu')
        await c.query('INSERT INTO avisos (da_acceso, asunto, texto, ruta) VALUES (FALSE, $1, $2, $3)', datos);
      else {
        const [filtro, valor] =
          'empresaId' in a.para
            ? ["p.empresa_id = $4 AND p.papel = 'responsable'", a.para.empresaId]
            : 'personaId' in a.para
              ? ['p.id = $4', a.para.personaId]
              : ['p.empresa_id = ANY($4)', await this.queEncajan(c, a.para)];
        await c.query(
          `INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta, tipo)
           SELECT p.id, FALSE, $1::text, $2::text, $3::text, $6::text FROM personas p JOIN empresas e ON e.id = p.empresa_id WHERE ${filtro} AND p.firme
             AND ($6::text IS NULL OR $6 <> ALL(p.sin_avisos))
             AND NOT EXISTS (SELECT 1 FROM avisos x WHERE x.persona_id = p.id AND x.asunto = $1 AND x.ruta = $3
                             AND ((x.enviado_at IS NULL AND x.intentos < ${INTENTOS})
                                  OR ($5 AND x.creado_at > now() - interval '1 day')))`,
          [...datos, valor, a.unaVezAlDia ?? false, tipo],
        );
      }
    }
  }

  /** A quien tuvo la idea, si no es responsable: a los responsables ya les llega lo del reto o el proyecto. */
  async contarAlAutor(c: Pick<Conexion, 'query'>, retoId: string, asunto: string): Promise<void> {
    const { rows } = await c.query<{ id: string; titulo: string; autor: string }>(
      `SELECT i.id, i.titulo, i.autor_id AS autor FROM ideas i JOIN retos r ON r.entrante_id = i.entrante_id
         JOIN personas p ON p.id = i.autor_id WHERE r.id = $1 AND p.papel = 'equipo'`,
      [retoId],
    );
    await this.apuntar(
      c,
      rows.map((i) => ({
        para: { personaId: i.autor },
        asunto,
        texto: `Idea «${i.titulo}».`,
        ruta: `ideas/${i.id}`,
        tipo: 'ideas',
      })),
    );
  }

  private async queEncajan(
    c: Pick<Conexion, 'query'>,
    { encajan, antes, salvo }: Extract<Destino, { encajan: unknown }>,
  ): Promise<string[]> {
    const { rows } = await c.query<{ id: string; perfil: PerfilProveedor | null }>(
      "SELECT id, perfil FROM empresas WHERE parte = 'proveedor' AND NOT por_revisar AND id <> ALL($1)",
      [salvo],
    );
    return rows.filter((e) => encaja(encajan, e.perfil) && !(antes && encaja(antes, e.perfil))).map((e) => e.id);
  }

  /**
   * Manda un enlace para entrar a quien tenga ese correo. No dice si existe. Si lo han invitado varias empresas y no ha
   * entrado con ninguna, le llega uno de cada una y elige.
   */
  async mandarEnlace(
    a: { correo: string } | { personaId: string },
    asunto = 'Tu enlace para entrar en Landu',
    texto = '',
  ): Promise<void> {
    if (!this.enviar) return;
    await this.db.pool.query(
      `INSERT INTO avisos (persona_id, da_acceso, asunto, texto, ruta)
       SELECT id, TRUE, $2, $3, '' FROM personas p WHERE ${'correo' in a ? 'lower(correo) = lower($1)' : 'id = $1'} AND baja_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM personas o WHERE o.firme AND o.id <> p.id AND lower(o.correo) = lower(p.correo))
         AND NOT EXISTS (SELECT 1 FROM avisos x WHERE x.persona_id = p.id AND x.da_acceso
                         AND x.creado_at > now() - interval '${ESPERA_ENLACE}')
       ORDER BY p.creada_at DESC LIMIT 5`,
      ['correo' in a ? a.correo : a.personaId, asunto, texto],
    );
    this.empezar();
  }

  /** No repite nada de lo que se ha escrito en el formulario: lo puede rellenar cualquiera con el correo de otro. */
  async apuntarRegistro(c: Pick<Conexion, 'query'>, registroId: string): Promise<void> {
    await c.query("INSERT INTO avisos (registro_id, da_acceso, asunto, texto, ruta) VALUES ($1, TRUE, $2, $3, '')", [
      registroId,
      'Confirma tu correo para entrar en Landu',
      'Alguien ha pedido abrir una cuenta en Landu con este correo. Si has sido tú, entra con este enlace. Sirve una vez y caduca en 7 días.',
    ]);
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
        `SELECT a.id, a.entrante_id, a.registro_id, a.plan_id, a.persona_id, p.empresa_id, e.nombre AS empresa,
           p.nombre, coalesce(p.correo, g.correo, r.datos->>'email', l.correo) AS correo,
           a.da_acceso, a.tipo, a.asunto, a.texto, a.ruta
         FROM avisos a LEFT JOIN personas p ON p.id = a.persona_id LEFT JOIN empresas e ON e.id = p.empresa_id
           LEFT JOIN retos_entrantes r ON r.id = a.entrante_id LEFT JOIN registros g ON g.id = a.registro_id
           LEFT JOIN planes_pedidos l ON l.id = a.plan_id
         WHERE a.enviado_at IS NULL AND a.probar_at <= now() AND a.intentos < ${INTENTOS}
         ORDER BY a.da_acceso DESC, (a.entrante_id IS NOT NULL OR a.plan_id IS NOT NULL), a.creado_at LIMIT 1 FOR UPDATE OF a SKIP LOCKED`,
      );
      const a = rows[0];
      if (!a) return false;
      const enlace = a.da_acceso || a.plan_id ? secreto() : null;
      try {
        await enviar({
          para: a.correo ?? undefined,
          asunto: a.asunto,
          ...this.redactar(a, enlace),
        });
      } catch (e) {
        // Ni a quién ni qué: solo que ha fallado.
        this.log.error(`No se ha podido enviar un aviso: ${motivo(e)}`);
        await c.query(
          "UPDATE avisos SET intentos = intentos + 1, probar_at = now() + interval '5 minutes' * 2 ^ intentos WHERE id = $1",
          [a.id],
        );
        return true;
      }
      if (enlace && a.registro_id)
        await c.query('UPDATE registros SET enlace_hash = $1, caduca_at = $2 WHERE id = $3', [
          ...[huella(enlace), new Date(Date.now() + ENLACE_MS), a.registro_id],
        ]);
      else if (enlace && a.plan_id)
        await c.query('UPDATE planes_pedidos SET enlace_hash = $2 WHERE id = $1', [a.plan_id, huella(enlace)]);
      else if (enlace)
        await c.query(
          'INSERT INTO accesos (enlace_hash, empresa_id, persona, caduca_at, persona_id) VALUES ($1, $2, $3, $4, $5)',
          [huella(enlace), a.empresa_id, a.nombre, new Date(Date.now() + ENLACE_MS), a.persona_id],
        );
      await c.query('UPDATE avisos SET enviado_at = now() WHERE id = $1', [a.id]);
      return true;
    });
  }

  private redactar(a: Fila, enlace: string | null) {
    const parrafos = a.texto.split('\n\n').filter(Boolean);
    const nombre = !a.nombre || a.nombre === SIN_NOMBRE ? undefined : nombreDePila(a.nombre);
    if (a.entrante_id)
      return componer(
        {
          titulo: a.asunto,
          parrafos,
          boton: { texto: 'Ver una hoja de ejemplo', url: `${this.web}/${a.ruta}` },
          cierre: CONFIRMACION.cierre,
        },
        this.web,
      );
    if (a.registro_id)
      return componer(
        {
          titulo: a.asunto,
          parrafos,
          boton: { texto: 'Entrar en Landu', url: `${this.web}/entrar#${enlace}` },
          cierre: ['Si no has sido tú, no hagas nada: sin abrirlo no se crea ninguna cuenta.'],
        },
        this.web,
      );
    if (a.plan_id)
      return componer(
        {
          titulo: a.asunto,
          parrafos,
          boton: { texto: 'Abrir el plan', url: `${this.web}/${a.ruta}#${enlace}` },
          cierre: [
            'Es un plan orientativo que prepara Landu, no el trabajo hecho para un cliente.',
            'Si no lo has pedido tú, no hagas nada: no te escribiremos más.',
          ],
        },
        this.web,
      );
    if (!a.persona_id)
      return componer(
        {
          nombre: null,
          titulo: a.asunto,
          parrafos,
          boton: { texto: 'Abrir el panel', url: `${this.web}/panel/plataforma` },
        },
        this.web,
      );
    if (enlace)
      return componer(
        {
          nombre,
          titulo: a.asunto,
          parrafos: [
            ...parrafos,
            `Entra en la zona de ${a.empresa} con este enlace. Sirve una vez y caduca en 7 días.`,
          ],
          boton: { texto: 'Entrar en Landu', url: `${this.web}/entrar#${enlace}` },
          cierre: ['Si no lo esperabas, no hagas nada.'],
        },
        this.web,
      );
    return componer(
      {
        nombre,
        titulo: a.asunto,
        parrafos,
        // Con `/` delante, la página está fuera de la zona.
        boton: a.ruta.startsWith('/')
          ? { texto: 'Leer las condiciones', url: `${this.web}${a.ruta}` }
          : { texto: BOTON[a.ruta.split('/')[0]!] ?? 'Abrir Landu', url: `${this.web}/zona/${a.ruta}` },
        elegir: a.tipo ? `${this.web}/zona/avisos` : undefined,
      },
      this.web,
    );
  }
}
