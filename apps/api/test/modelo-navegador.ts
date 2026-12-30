import { abrirModelo, ultimo } from './modelo-prueba';

/** El modelo de las pruebas de navegador: `tsx test/modelo-navegador.ts 3203`. Contesta según lo que se le pida. */
void abrirModelo((r) => {
  const { herramienta, texto } = ultimo(r);
  if (texto.includes('"prueba"')) return { texto: '¿Y si un lunes es festivo?' };
  if (herramienta)
    return { texto: 'Te lo dejo **escrito** abajo.\n- Míralo en [Retos](retos)\n- [Otra web](https://malo.example)' };
  const idea = /"pantalla":"ideas\/([\da-f-]{36})"/.exec(JSON.stringify(r.messages).replaceAll('\\"', '"'))?.[1];
  const cajas = {
    titulo: 'Las cajas se cuentan a mano',
    descripcion: 'Contamos a mano las cajas de cada pedido y fallan 3 de cada 100.',
    preguntas: ['Cuántos pedidos preparáis al día'],
  };
  if (texto === 'Mejora esta idea' && idea) return { usa: 'preparar_reto', con: { ...cajas, idea_id: idea } };
  if (texto.includes('reto nuevo') || texto.includes('proponer un reto')) return { usa: 'preparar_reto', con: cajas };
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
