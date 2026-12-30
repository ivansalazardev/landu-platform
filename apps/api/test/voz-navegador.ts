import { abrirVoz } from './voz-prueba';

/** La voz de las pruebas de navegador: `tsx test/voz-navegador.ts 3207`. */
void abrirVoz(
  (audio) => (audio.length < 200 ? '' : 'Contamos las cajas a mano y siempre hay errores.'),
  Number(process.argv[2]),
);
