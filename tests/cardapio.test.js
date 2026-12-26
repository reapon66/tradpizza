import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { CARDAPIO } from '../src/data/cardapio.js';

test('tem 87 pizzas e 80 esfihas, com ids únicos', () => {
  assert.equal(CARDAPIO.filter((s) => s.tipo === 'pizza').length, 87);
  assert.equal(CARDAPIO.filter((s) => s.tipo === 'esfiha').length, 80);
  assert.equal(new Set(CARDAPIO.map((s) => s.id)).size, CARDAPIO.length);
});

test('nenhum preço nem adicional no cardápio', () => {
  for (const s of CARDAPIO) {
    assert.ok(!('preco' in s) && !('adicionais' in s), s.id);
    assert.doesNotMatch(s.nome + s.descricao, /R\$|\d+,\d\d/, s.id);
  }
});

test('todo sabor tem descrição, receita e foto que existe (ou null)', () => {
  const semFoto = [];
  for (const s of CARDAPIO) {
    assert.ok(s.descricao.length > 5, s.id);
    assert.ok(s.receita.length >= 1, s.id);
    if (s.foto === null) semFoto.push(s.id);
    else assert.ok(existsSync(`public/${s.foto}`), `falta ${s.foto}`);
  }
  assert.deepEqual(semFoto, ['pizza-ninho-com-kinder-bueno-e-morango']);
  assert.equal(readdirSync('public/fotos').length, CARDAPIO.length - 1);
});
