import { abrirModelo, ultimo } from './modelo-prueba';

/** El modelo de las pruebas de navegador: `tsx test/modelo-navegador.ts 3203`. Contesta según lo que se le pida. */
void abrirModelo((r) => {
  const { herramienta, texto } = ultimo(r);
  if (herramienta)
    return { texto: 'Te lo dejo **escrito** abajo.\n- Míralo en [Retos](retos)\n- [Otra web](https://malo.example)' };
  if (texto.includes('reto nuevo'))
    return { usa: 'preparar_reto', con: { texto: 'Contamos a mano las cajas de cada pedido y fallan 3 de cada 100.' } };
  const reto = /"retos":\[\{"id":"([\da-f-]{36})"/.exec(JSON.stringify(r.messages).replaceAll('\\"', '"'))?.[1];
  if (texto.includes('propuesta') && reto)
    return {
      usa: 'preparar_propuesta',
      con: {
        reto_id: reto,
        solucion: 'Una cámara cuenta las cajas antes de cerrar el pedido.',
        entregas: [{ titulo: 'Prueba en una línea', criterios: ['Cuenta bien 99 de cada 100 cajas'] }],
      },
    };
  return texto.includes('falla') ? { falla: 400 } : { texto: 'No tienes nada pendiente.' };
}, Number(process.argv[2]));
