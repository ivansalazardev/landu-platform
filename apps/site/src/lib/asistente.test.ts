import assert from 'node:assert/strict';
import test from 'node:test';
import { MAXIMO_CHARLA, PeticionAsistenteSchema } from '@landu/contracts';
import { recortar, type Turno } from './asistente';

const turno = (de: Turno['de'], texto: string): Omit<Turno, 'id'> => ({ de, texto, borradores: [] });

test('una conversación larga se recorta hasta que el servicio la admite, y conserva la última pregunta', () => {
  const larga = Array.from({ length: 60 }, (_, i) => turno(i % 2 ? 'asistente' : 'yo', `${i} `.padEnd(1900, 'x')));
  const mensajes = recortar([...larga, turno('yo', 'La última')]);
  assert.equal(mensajes[0]!.de, 'yo');
  assert.equal(mensajes.at(-1)!.texto, 'La última');
  assert.ok(mensajes.length > 5 && mensajes.reduce((s, m) => s + m.texto.length, 0) <= MAXIMO_CHARLA);
  assert.ok(PeticionAsistenteSchema.safeParse({ pantalla: '', mensajes }).success);
});

test('el asistente vuelve a leer lo que dejó escrito y sabe si ya se envió', () => {
  const borrador = {
    id: 'b1',
    tipo: 'reto' as const,
    idea: null,
    titulo: 'Pedidos a mano',
    descripcion: 'Copiamos pedidos a mano.',
    alcance: '',
    preguntas: [],
  };
  const mensajes = recortar([
    turno('yo', 'Escríbelo'),
    { de: 'asistente', texto: 'Hecho.', borradores: [borrador, { ...borrador, enviado: true }] },
    turno('yo', 'Más corto'),
  ]);
  assert.match(
    mensajes[1]!.texto,
    /^Hecho\.\n\nBorrador \(sin enviar\): .*Copiamos.*\n\nBorrador \(enviado por la persona\)/s,
  );
});
