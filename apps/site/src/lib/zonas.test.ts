import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROVINCIAS } from './problemas';
import { zonaAmplia } from './zonas';

test('cada provincia tiene una zona amplia, que nunca es su propio nombre', () => {
  for (const p of PROVINCIAS) {
    assert.ok(zonaAmplia(p), p);
    assert.notEqual(zonaAmplia(p), p);
  }
  assert.equal(zonaAmplia('otra cosa'), '');
});
