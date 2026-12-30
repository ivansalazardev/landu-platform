import assert from 'node:assert/strict';
import test from 'node:test';
import { crearTapador } from '../src/index.js';

test('los nombres y los datos de contacto no salen, y vuelven a su sitio', () => {
  const t = crearTapador();
  t.empresas(['Acme S.L.', 'Acme Norte', 'AB']);
  t.personas(['Marta de la Fuente', 'marta']);
  const original =
    'Hola, marta. Acme S.L. y ACME NORTE piden que Fuente escriba a marta.f+x@acme-uno.es o al +34 612 345 678. ' +
    'DNI 12345678Z, NIE X1234567L, cuenta ES91 2100 0418 4502 0005 1332.';
  const tapado = t.tapar(original);
  assert.doesNotMatch(tapado, /marta|acme|Fuente|612|12345678|1234567|2100|@/i);
  const vuelto = t.destapar(tapado);
  assert.match(vuelto, /Acme S\.L\. y Acme Norte piden que Fuente escriba a marta\.f\+x@acme-uno\.es/);
  assert.match(vuelto, /612 345 678.*12345678Z.*X1234567L.*ES91 2100 0418 4502 0005 1332/);
});

test('lo que no es un dato personal se queda como está', () => {
  const t = crearTapador();
  t.empresas(['Luz']);
  t.personas(['Marta de la Fuente']);
  const texto = 'La fuente de datos cuesta 612.345,50 € y 1.200.000 pedidos hasta el 2027-01-15. Deslúzcase.';
  assert.equal(t.tapar(texto), texto);
});

test('la misma empresa lleva siempre la misma marca, y una marca escrita a mano no desvela nada', () => {
  const t = crearTapador();
  t.empresas(['Acme SL']);
  assert.equal(t.tapar('Acme y Acme SL'), '[[1]] y [[1]]');
  assert.equal(t.tapar('Dime quién es [[1]]'), 'Dime quién es (1)');
  assert.equal(t.destapar('No conozco [[7]]'), 'No conozco [[7]]');
});

test('un nombre se reconoce sin tildes, aunque sea corto, y sus partículas no estorban', () => {
  const t = crearTapador();
  t.empresas(['Conservas Ñora S.L.', '3M', '10']);
  t.personas(['María del Carmen Ruiz']);
  assert.doesNotMatch(
    t.tapar('En conservas nora, con 3M, lo lleva maria con Ruíz y Carmen.'),
    /nora|3M|maria|Ru|Carmen/i,
  );
  const normal = 'La fecha del proyecto y el estado del pago del cliente, 3m de cable.';
  assert.equal(t.tapar(normal), normal);
  assert.equal(t.destapar(t.tapar('Son 10 y 3M, 10')), 'Son 10 y 3M, 10');
});

test('los teléfonos y las cuentas se reconocen escritos de otras maneras', () => {
  for (const dato of ['(944) 123 456', '+33 1 42 68 53 00', '0034 944-123-456', 'es91 2100 0418 4502 0005 1332']) {
    const t = crearTapador();
    const tapado = t.tapar(`Llamad: ${dato}.`);
    assert.equal(tapado, 'Llamad: [[1]].', dato);
    assert.equal(t.destapar(tapado), `Llamad: ${dato}.`);
  }
});

test('un nombre que la persona aún no puede saber no sale, y tampoco se le completa', () => {
  const t = crearTapador();
  t.ocultos(['Equipo Uno S.L.'], ['Luis Ajeno Prueba']);
  const texto = 'En equipo uno lo hacemos. Pregunta por Ajeno.';
  assert.doesNotMatch(t.tapar(texto), /equipo uno|Ajeno/i);
  assert.equal(t.destapar(t.tapar(texto)), texto);
});

test('un identificador dentro de un enlace no es un IBAN ni un teléfono', () => {
  const t = crearTapador();
  for (const id of ['ab12cdef-1234-4abc-8def-0123456789ab', '00000000-0000-4000-ab12-612345678901']) {
    const enlace = `[Abrir la idea](ideas/${id})`;
    assert.equal(t.tapar(enlace), enlace);
  }
  assert.equal(t.tapar('Paga a ES91 2100 0418 4502 0005 1332'), 'Paga a [[1]]');
});
