import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CARDAPIO, porId } from '../src/data/cardapio.js';
import { Modelo } from '../src/three/modelo.js';

const materiais = {
  criar(nome) {
    const m = new THREE.MeshStandardMaterial();
    m.userData = { uRev: { value: 2 }, uForno: { value: 1 } };
    if (['queijo', 'queijoMolho', 'molho', 'creme', 'mesclado', 'tostado', 'fio', 'calda'].includes(nome)) m.defines = { USA_REV: '' };
    return m;
  },
};
const montar = (tipo, ...ids) => new Modelo({ tipo, sabores: ids.map((i) => porId.get(i)), materiais, leve: true });

function conferir(modelo, nome) {
  let pedacos = 0;
  modelo.raiz.updateMatrixWorld(true);
  modelo.raiz.traverse((o) => {
    if (o.isInstancedMesh) { pedacos += o.count; assert.ok(o.instanceMatrix.array.every(Number.isFinite), `${nome}: matriz com NaN`); }
    else if (o.isMesh) for (const a of Object.values(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), `${nome}: NaN`);
  });
  return pedacos;
}

// três blocos independentes, para rodar em paralelo
const parte = Number(process.env.PARTE ?? -1);
test('todos os sabores montam sem erro', () => {
  CARDAPIO.forEach((s, i) => {
    if (parte >= 0 && i % 3 !== parte) return;
    const m = new Modelo({ tipo: s.tipo, sabores: [s], materiais, leve: true });
    conferir(m, s.id);
    assert.equal(m.metades[0].camadas.length, s.receita.length, s.id);
    assert.ok(m.duracao > 1 && m.duracao < 12, `${s.id}: ${m.duracao}s`);
    m.liberar();
  });
});

test('meio a meio: cada metade fica do seu lado', () => {
  const m = montar('pizza', 'pizza-calabresa', 'pizza-brigadeiro');
  conferir(m, 'meio');
  assert.equal(m.metades.length, 2);
  const lado = (mt) => ({ x, z }) => { const a = Math.atan2(z, x) - mt.t0; return ((a % 6.283185) + 6.283185) % 6.283185 <= mt.tl + 1e-6; };
  m.metades.forEach((mt) => mt.camadas.forEach((c) => c.pedacos.forEach((p) => assert.ok(p.itens.every(lado(mt)), c.id))));
});

test('mesma receita monta sempre a mesma pizza', () => {
  const pos = () => montar('pizza', 'pizza-portuguesa').metades[0].camadas.flatMap((c) => c.pedacos.flatMap((p) => p.itens.map((i) => i.x + i.z)));
  assert.deepEqual(pos(), pos());
});

test('camadas entram em ordem e o que ainda não entrou fica escondido', () => {
  const m = montar('pizza', 'pizza-calabresa');
  m.montar(0);
  assert.ok(m.metades[0].camadas.every((c) => c.grupos.every((g) => !g.visible)));
  m.montar(Infinity);
  assert.ok(m.metades[0].camadas.every((c) => c.grupos.every((g) => g.visible)));
});
