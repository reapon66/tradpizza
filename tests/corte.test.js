import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cortar } from '../src/three/corte.js';

const area = (g) => {
  let s = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = g.attributes.position;
  for (let i = 0; i < g.index.count; i += 3) {
    a.fromBufferAttribute(p, g.index.getX(i)); b.fromBufferAttribute(p, g.index.getX(i + 1)); c.fromBufferAttribute(p, g.index.getX(i + 2));
    s += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return s;
};

test('corte separa a barra em duas metades fechadas', () => {
  const barra = new THREE.BoxGeometry(2, 0.2, 0.2, 7, 1, 1).translate(0, 0, 0.5);
  const dois = cortar(barra, [Math.PI / 2], (x) => (x > 0 ? 0 : 1), 2);
  dois.forEach((g, i) => {
    assert.ok(Math.abs(area(g) - (0.8 + 0.08)) < 1e-4, `área ${area(g)}`); // 4 lados de 1 m + 2 tampas
    g.computeBoundingBox();
    assert.ok(i ? g.boundingBox.max.x < 1e-6 : g.boundingBox.min.x > -1e-6);
  });
});
