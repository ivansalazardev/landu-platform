import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('Falta DATABASE_URL: hace falta un PostgreSQL con las migraciones aplicadas.');

/** Solo existe mientras corren las pruebas. */
export const CLAVE_PRUEBA = 'clave-solo-de-prueba';

/** Prueba la web y el servicio ya compilados, con una base de datos real. */
export default defineConfig({
  testDir: '.',
  outputDir: './resultados',
  forbidOnly: !!process.env.CI,
  // Sin reintentos: si una prueba falla a veces, hay que arreglarla y no repetirla hasta que salga bien.
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3200',
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    screenshot: 'only-on-failure',
    // Un botón que no está falla pronto, no al agotar la prueba entera.
    actionTimeout: 15_000,
  },
  webServer: [
    {
      // La fuente oficial, inventada: las pruebas no dependen de la de verdad.
      command: 'pnpm tsx test/fuente-navegador.ts 3202',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3202/',
    },
    {
      // El modelo del asistente, también inventado.
      command: 'pnpm tsx test/modelo-navegador.ts 3203',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3203/',
    },
    {
      // Quien pasa la voz a texto, inventado también.
      command: 'pnpm tsx test/voz-navegador.ts 3207',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3207/',
    },
    {
      // El antivirus, inventado: solo conoce el virus de prueba.
      command: 'pnpm tsx test/antivirus-navegador.ts 3208 3209',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3209/',
    },
    {
      // El buzón: lo que manda el servicio se lee aquí.
      command: 'pnpm tsx test/correo-navegador.ts 3204 3205',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3205/',
    },
    {
      command: 'node dist/main-retos.js',
      cwd: '../../apps/api',
      url: 'http://127.0.0.1:3201/health',
      env: {
        DATABASE_URL,
        PORT: '3201',
        CORS_ORIGIN: 'http://127.0.0.1:3200',
        PANEL_CLAVE: CLAVE_PRUEBA,
        LICITACIONES_CARGA: 'true',
        LICITACIONES_URL: 'http://127.0.0.1:3202',
        ANTHROPIC_API_KEY: 'clave-inventada',
        ASISTENTE_URL: 'http://127.0.0.1:3203',
        VOZ_REGION: 'eu-central-1',
        VOZ_URL: 'http://127.0.0.1:3207',
        AWS_ACCESS_KEY_ID: 'inventada',
        AWS_SECRET_ACCESS_KEY: 'inventada',
        SERVICIO_URL: 'http://127.0.0.1:3201',
        // Quien hace de Claude en las pruebas.
        CONEXION_ORIGENES: 'http://127.0.0.1:3206',
        SMTP_URL: 'smtp://127.0.0.1:3204',
        // Apagado en producción. Las pruebas de la web lo ven cerrado; `registro.spec.ts`, abierto.
        REGISTRO_ABIERTO: 'true',
        ARCHIVOS_DIR: join(tmpdir(), 'landu-archivos-navegador'),
        ANTIVIRUS_URL: 'tcp://127.0.0.1:3208',
        AVISOS_DE: 'landu@landu.example',
        AVISOS_PARA: 'equipo@landu.example',
      },
    },
    {
      command: 'pnpm next start -p 3200',
      cwd: '../../apps/site',
      url: 'http://127.0.0.1:3200',
      env: { TITULAR_NOMBRE: 'Titular de Prueba', TITULAR_NIF: '00000000T', TITULAR_DOMICILIO: 'Calle Inventada 1' },
    },
  ],
});
