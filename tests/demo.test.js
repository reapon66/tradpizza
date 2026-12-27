import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDAPIO } from '../src/data/cardapio.js';
import { sorteio } from '../src/three/util.js';
import { Baralho } from '../src/demo/baralho.js';
import { roteiro, cenaEm, titulo, descricaoUtil } from '../src/demo/roteiro.js';
import { siteMudou } from '../src/demo/versao.js';

test('uma volta do sorteio passa por todos os sabores sem repetir', () => {
  const b = new Baralho(CARDAPIO, sorteio(1));
  const volta = Array.from({ length: CARDAPIO.length }, () => b.proximo().id);
  assert.equal(new Set(volta).size, CARDAPIO.length);
  assert.notDeepEqual(volta, CARDAPIO.map((s) => s.id));
});

test('a volta seguinte vem em outra ordem', () => {
  const b = new Baralho(CARDAPIO, sorteio(2));
  const volta = () => Array.from({ length: CARDAPIO.length }, () => b.proximo().id);
  assert.notDeepEqual(volta(), volta());
});

test('o último de uma volta nunca abre a seguinte', () => {
  for (let semente = 0; semente < 200; semente++) {
    const b = new Baralho(['a', 'b', 'c'], sorteio(semente));
    let antes = null;
    for (let i = 0; i < 12; i++) { const x = b.proximo(); assert.notEqual(x, antes, `semente ${semente}`); antes = x; }
  }
});

test('conta as voltas completas', () => {
  const b = new Baralho(['a', 'b'], sorteio(3));
  b.proximo(); b.proximo();
  assert.equal(b.voltas, 0);
  b.proximo();
  assert.equal(b.voltas, 1);
});

test('as cenas vêm emendadas, da entrada à troca', () => {
  const cenas = roteiro({ montagem: 5, ingredientes: 6 });
  assert.deepEqual(cenas.map((c) => c.nome), ['entrada', 'montagem', 'fatia', 'camadas', 'vitrine', 'troca']);
  assert.equal(cenas[0].ini, 0);
  for (let i = 1; i < cenas.length; i++) assert.equal(cenas[i].ini, cenas[i - 1].fim);
});

test('com poucos ingredientes não separa camadas, passeia de perto', () => {
  assert.ok(roteiro({ montagem: 3, ingredientes: 2 }).some((c) => c.nome === 'rasante'));
  assert.ok(!roteiro({ montagem: 3, ingredientes: 2 }).some((c) => c.nome === 'camadas'));
  assert.ok(roteiro({ montagem: 3, ingredientes: 3 }).some((c) => c.nome === 'camadas'));
});

test('cenaEm acha a cena do instante e para na última', () => {
  const cenas = roteiro({ montagem: 5, ingredientes: 6 });
  assert.equal(cenaEm(cenas, 0).nome, 'entrada');
  assert.equal(cenaEm(cenas, cenas[1].ini).nome, 'montagem');
  assert.equal(cenaEm(cenas, 999).nome, 'troca');
});

test('o título separa o complemento entre parênteses', () => {
  assert.deepEqual(titulo('Divina (costela com queijo coalho)'), { principal: 'Divina', resto: 'costela com queijo coalho' });
  assert.deepEqual(titulo('Calabresa'), { principal: 'Calabresa', resto: '' });
});

test('descrição igual ao único ingrediente não aparece duas vezes', () => {
  assert.equal(descricaoUtil('Nutella original', ['Nutella original']), '');
  assert.equal(descricaoUtil('Nutella original com leite Ninho', ['Nutella original', 'Leite Ninho']), 'Nutella original com leite Ninho');
});

test('percebe quando o site foi publicado de novo', () => {
  const pagina = (s) => `<head><script type="module" crossorigin src="../assets/${s}"></script></head>`;
  assert.equal(siteMudou(pagina('index-a1.js'), '../assets/index-a1.js'), false);
  assert.equal(siteMudou(pagina('index-b2.js'), '../assets/index-a1.js'), true);
  assert.equal(siteMudou('<h1>Entre na rede do shopping</h1>', '../assets/index-a1.js'), false);
});
