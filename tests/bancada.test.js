import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CARDAPIO, porId } from '../src/data/cardapio.js';
import { Modelo } from '../src/three/modelo.js';
import { Bancada, RAIO_TABUA } from '../src/demo/bancada.js';
import { roteiro } from '../src/demo/roteiro.js';

const materiais = {
  criar() {
    const m = new THREE.MeshStandardMaterial();
    m.userData = { uRev: { value: 2 }, uForno: { value: 1 } };
    return m;
  },
};
const nova = (sabor) => new Bancada({ sabor, materiais, leve: true });

test('os ingredientes de todo sabor aparecem na bancada, sem invadir a tábua', () => {
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  for (const s of CARDAPIO) {
    const b = nova(s);
    b.raiz.updateMatrixWorld(true);
    assert.deepEqual([...new Set(b.porcoes.map((x) => x.id))].sort(), [...new Set(s.receita.map((c) => c.id))].sort(), s.id);
    b.raiz.traverse((o) => {
      if (!o.isInstancedMesh) return;
      assert.ok(o.instanceMatrix.array.every(Number.isFinite), `${s.id}: matriz com NaN`);
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
        assert.ok(Math.hypot(p.x, p.z) > RAIO_TABUA, `${s.id}: pedaço em cima da tábua`);
      }
    });
    b.liberar();
  }
});

test('as porções não ficam uma em cima da outra', () => {
  for (const s of CARDAPIO) {
    const b = nova(s), l = b.porcoes;
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
      const d = Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z);
      assert.ok(d > l[i].r + l[j].r - 0.02, `${s.id}: porções ${j} e ${i} encavaladas`);
    }
    b.liberar();
  }
});

test('sabor de um ingrediente só também enche a bancada', () => {
  const b = nova(porId.get('pizza-nutella'));
  assert.ok(b.porcoes.length >= 4, `só ${b.porcoes.length} porções`);
  b.liberar();
});

test('liberar solta tudo que a bancada criou', () => {
  const b = nova(porId.get('pizza-frango-supremo')), pai = new THREE.Group();
  pai.add(b.raiz);
  let soltas = 0;
  b.raiz.traverse((o) => { if (o.isInstancedMesh) o.addEventListener('dispose', () => soltas++); });
  let malhas = 0;
  b.raiz.traverse((o) => { if (o.isInstancedMesh) malhas++; });
  b.liberar();
  assert.equal(pai.children.length, 0);
  assert.equal(soltas, malhas);
});

test('nenhum sabor passa rápido demais nem se arrasta', () => {
  for (const s of CARDAPIO) {
    const m = new Modelo({ tipo: s.tipo, sabores: [s], materiais, leve: true });
    const total = roteiro({ montagem: m.duracao, ingredientes: s.receita.length }).at(-1).fim;
    assert.ok(total >= 14 && total <= 34, `${s.id}: ${total.toFixed(1)} s`);
    m.liberar();
  }
});
