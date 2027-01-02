import { z } from 'zod';

const vacioEsAusente = (v: unknown) => (v === '' ? undefined : v);

/** Sin valores por defecto para la base de datos ni el origen: si faltan, el servicio no arranca. */
export const RetosConfigSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    HOST: z.string().min(1).default('0.0.0.0'),
    DATABASE_URL: z.string().min(1),
    /** La web y el servicio van bajo el mismo dominio (`x.es` y `api.x.es`): si no, no se puede entrar en la zona. */
    CORS_ORIGIN: z.string().min(1),
    /** Dirección pública de la web, para los enlaces de los correos. Si falta, el primer origen permitido. */
    WEB_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /** Cabecera en la que el alojamiento pone la IP real, p. ej. `x-forwarded-for`. Si trae varias, vale la última. */
    IP_HEADER: z.preprocess(vacioEsAusente, z.string().toLowerCase().optional()),
    /** Clave para entrar al panel. Sin ella, el panel está cerrado. */
    PANEL_CLAVE: z.preprocess(vacioEsAusente, z.string().min(16).optional()),
    /** Que clientes y proveedores se den de alta solos desde la web. Solo con `true`; hace falta el correo. */
    REGISTRO_ABIERTO: z.preprocess((v) => v === 'true', z.boolean()).default(false),
    /** Leer cada día las licitaciones de la fuente oficial. Solo con `true`. */
    LICITACIONES_CARGA: z.preprocess((v) => v === 'true', z.boolean()).default(false),
    /** Otra dirección de la fuente, para las pruebas. */
    LICITACIONES_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /** Clave de la API de Anthropic. Sin ella no hay asistente. */
    ANTHROPIC_API_KEY: z.preprocess(vacioEsAusente, z.string().optional()),
    /** Preguntas al asistente que puede hacer cada empresa en un día. */
    ASISTENTE_TOPE_DIARIO: z.preprocess(vacioEsAusente, z.coerce.number().int().positive().default(60)),
    /** Otra dirección del modelo, para las pruebas. */
    ASISTENTE_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /**
     * Región de Amazon Transcribe para contar un reto hablando. Solo de la Unión Europea: son voces de personas. Sin
     * ella, o sin asistente, no se ofrece.
     */
    VOZ_REGION: z.preprocess(vacioEsAusente, z.enum(['eu-central-1', 'eu-west-1']).optional()),
    /** Otra dirección para transcribir, para las pruebas. */
    VOZ_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /** Dirección pública de este servicio, para conectar Claude y ChatGPT. Sin ella no se ofrece la conexión. */
    SERVICIO_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /** De qué sitios se acepta una conexión, separados por comas. */
    CONEXION_ORIGENES: z.preprocess(
      vacioEsAusente,
      z.string().default('https://claude.ai,https://claude.com,https://chatgpt.com'),
    ),
    /** Cubo de S3 en el que se guardan los archivos de los clientes. Sin él, ni carpeta, no se adjuntan. */
    ARCHIVOS_CUBO: z.preprocess(vacioEsAusente, z.string().optional()),
    /** Región del cubo. Solo de la Unión Europea: son datos de clientes. */
    ARCHIVOS_REGION: z.preprocess(
      vacioEsAusente,
      z
        .string()
        .regex(/^eu-(north|south|west|central)-\d$/)
        .refine((r) => r !== 'eu-west-2' && r !== 'eu-central-2', 'ARCHIVOS_REGION tiene que ser de la Unión Europea.')
        .optional(),
    ),
    /** Dirección de otro servicio compatible con S3. Sin ella, Amazon. */
    ARCHIVOS_S3_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    /** En vez del cubo, una carpeta. Para desarrollar y probar. */
    ARCHIVOS_DIR: z.preprocess(vacioEsAusente, z.string().optional()),
    /** Lo que puede ocupar cada empresa, en MB. */
    ARCHIVOS_TOPE_MB: z.preprocess(vacioEsAusente, z.coerce.number().positive().default(5_000)),
    /** ClamAV, que revisa cada archivo antes de guardarlo: `tcp://servidor:3310`. */
    ANTIVIRUS_URL: z.preprocess(
      vacioEsAusente,
      z
        .string()
        .regex(/^tcp:\/\/[\w.-]+:\d+$/, 'ANTIVIRUS_URL tiene que ser como tcp://servidor:3310.')
        .optional(),
    ),
    /**
     * Región de Amazon SES para enviar los correos, con los permisos del propio servicio y sin clave guardada. Solo de la
     * Unión Europea: llevan datos personales. Si está, se usa en vez de `SMTP_URL`.
     */
    SES_REGION: z.preprocess(
      vacioEsAusente,
      z.enum(['eu-south-2', 'eu-central-1', 'eu-west-1', 'eu-west-3']).optional(),
    ),
    /** Otra dirección de SES, para las pruebas. */
    SES_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    SMTP_URL: z.preprocess(vacioEsAusente, z.string().url().optional()),
    AVISOS_DE: z.preprocess(vacioEsAusente, z.string().email().optional()),
    AVISOS_PARA: z.preprocess(vacioEsAusente, z.string().email().optional()),
  })
  .refine(
    (c) => [c.SES_REGION ?? c.SMTP_URL, c.AVISOS_DE, c.AVISOS_PARA].filter(Boolean).length % 3 === 0,
    'Para avisar por correo hacen falta SES_REGION o SMTP_URL, AVISOS_DE y AVISOS_PARA.',
  )
  .refine(
    (c) => Boolean(c.ARCHIVOS_CUBO) === Boolean(c.ARCHIVOS_REGION) && !(c.ARCHIVOS_CUBO && c.ARCHIVOS_DIR),
    'Los archivos van a un cubo (ARCHIVOS_CUBO y ARCHIVOS_REGION, las dos) o a una carpeta (ARCHIVOS_DIR), no a los dos.',
  )
  .refine(
    (c) =>
      c.NODE_ENV !== 'production' || c.ANTIVIRUS_URL || !(c.ARCHIVOS_CUBO || c.ARCHIVOS_DIR || c.ANTHROPIC_API_KEY),
    'Para guardar archivos (ARCHIVOS_CUBO o ARCHIVOS_DIR) o leerlos (ANTHROPIC_API_KEY) hace falta un antivirus: pon ANTIVIRUS_URL.',
  )
  .refine(
    (c) => c.NODE_ENV !== 'production' || !c.SERVICIO_URL || c.SERVICIO_URL.startsWith('https://'),
    'SERVICIO_URL tiene que empezar por https://.',
  )
  .refine(
    (c) => c.NODE_ENV !== 'production' || !c.ARCHIVOS_S3_URL || c.ARCHIVOS_S3_URL.startsWith('https://'),
    'ARCHIVOS_S3_URL tiene que empezar por https://.',
  )
  .transform((c) => ({
    ...c,
    SERVICIO_URL: c.SERVICIO_URL?.replace(/\/$/, ''),
    CONEXION_ORIGENES: c.CONEXION_ORIGENES.split(',').map((o) => o.trim()),
    WEB_URL: (c.WEB_URL ?? c.CORS_ORIGIN.split(',')[0]!.trim()).replace(/\/$/, ''),
  }));
export type RetosConfig = z.infer<typeof RetosConfigSchema>;
