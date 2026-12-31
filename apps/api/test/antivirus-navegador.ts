import { createServer } from 'node:http';
import { abrirAntivirus } from './antivirus-prueba';

/** El antivirus de las pruebas de navegador: `tsx test/antivirus-navegador.ts 3208 3209`. El segundo dice que ya está. */
void abrirAntivirus(Number(process.argv[2])).then(() =>
  createServer((_, res) => res.end('antivirus')).listen(Number(process.argv[3]), '127.0.0.1'),
);
