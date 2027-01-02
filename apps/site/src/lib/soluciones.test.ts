import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PLANES } from '@landu/contracts';
import { calcularCosteAnual } from '@landu/core';
import { DETALLES } from '../../planes/detalle';
import { coste, rutaSolucion, semanas, SOLUCIONES } from './soluciones';

test('cada plan tiene su dirección y sus cuentas salen', () => {
  assert.equal(new Set(SOLUCIONES.map(rutaSolucion)).size, SOLUCIONES.length);
  for (const s of SOLUCIONES) {
    assert.ok(calcularCosteAnual(s.tipo, s.cifras), `${s.ruta}: faltan cifras para calcular el coste`);
    assert.ok(semanas(s) >= 6 && semanas(s) <= 12, `${s.ruta}: ${semanas(s)} semanas`);
    const [desde, hasta] = coste(s);
    assert.ok(desde >= 14_000 && hasta <= 45_000 && desde < hasta, `${s.ruta}: de ${desde} a ${hasta} €`);
  }
});

test('ningún plan da a entender que Landu ya ha resuelto ese reto', () => {
  for (const s of SOLUCIONES) {
    assert.doesNotMatch(JSON.stringify(s), /retos? resueltos?|caso de éxito|nuestros clientes|otros clientes/i, s.ruta);
    if (/caso/i.test(s.fuente?.texto ?? '')) assert.match(s.fuente!.texto, /ajeno a Landu/, s.ruta);
  }
});

test('el plan que llega por correo es el de la página, y está completo', () => {
  assert.deepEqual(Object.fromEntries(SOLUCIONES.map((s) => [s.ruta, s.reto])), PLANES);
  for (const s of SOLUCIONES) {
    const d = DETALLES[s.ruta];
    assert.equal(d.entregas.length, s.fases.length, s.ruta);
    assert.equal(d.tuParte.length, s.fases.length, s.ruta);
    assert.equal(d.respuestas.length, s.preguntas.length, s.ruta);
    assert.ok(fs.existsSync(path.resolve(`public/planes/${s.ruta}.pdf`)), `falta el PDF de ${s.ruta}`);
  }
});
