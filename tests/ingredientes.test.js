import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDAPIO } from '../src/data/cardapio.js';
import { ROTULOS } from '../src/data/rotulos.js';
import { INGREDIENTES } from '../src/three/ingredientes.js';
import { sorteio, hash } from '../src/three/util.js';

test('todo ingrediente das receitas existe na biblioteca 3D e tem nome', () => {
  for (const s of CARDAPIO) for (const c of s.receita) {
    assert.ok(INGREDIENTES[c.id], `${s.id}: falta o 3D de "${c.id}"`);
    assert.ok(ROTULOS[c.id], `${s.id}: falta o nome de "${c.id}"`);
  }
});

test('nenhum ingrediente sobrando na biblioteca', () => {
  const usados = new Set(CARDAPIO.flatMap((s) => s.receita.map((c) => c.id)));
  assert.deepEqual(Object.keys(INGREDIENTES).filter((id) => !usados.has(id)), []);
});

test('receitas conferidas na mão', () => {
  const r = (id) => CARDAPIO.find((s) => s.id === id).receita.map((c) => c.id).join(' ');
  assert.equal(r('pizza-calabresa'), 'molho mussarela calabresa cebola azeitona oregano');
  assert.equal(r('pizza-banoffe'), 'docedeleite banana canela');
  assert.equal(r('pizza-ferrero-rocher'), 'chocolate ferrero amendoim');
  assert.equal(r('esfiha-carne'), 'carnemoida');
});

test('toda geometria é válida: sem NaN, com normal, uv, cor e tamanho plausível', () => {
  for (const [id, def] of Object.entries(INGREDIENTES)) {
    const partes = [def.tipo === 'pecas' ? def : null, ...(def.extra ?? [])].filter(Boolean);
    partes.forEach((d, p) => {
      for (let i = 0; i < d.variantes; i++) {
        const g = d.geo(sorteio(hash(`${id}/${p}/${i}`)), i);
        for (const nome of ['position', 'normal', 'uv', 'color']) {
          const a = g.attributes[nome];
          assert.ok(a, `${id}: sem ${nome}`);
          assert.ok(a.array.every(Number.isFinite), `${id}: NaN em ${nome}`);
        }
        g.computeBoundingSphere();
        assert.ok(g.boundingSphere.radius > 0.003 && g.boundingSphere.radius < 0.35, `${id}: raio ${g.boundingSphere.radius}`);
      }
    });
  }
});
